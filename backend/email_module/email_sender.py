"""
Enhanced Email Sender for CIVICA Civic Reporting Platform.

Features:
- HTML + plain-text multipart emails (professional formatting)
- Automatic TLS (port 587) with SSL fallback (port 465)
- Retry logic with exponential backoff (up to 3 attempts)
- Detailed structured error reporting
- Configurable via environment variables
- Attachment support
"""

import smtplib
import os
import time
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
from typing import Optional, List
from pathlib import Path
from dotenv import load_dotenv

# Load env from both the email_module dir and the parent backend dir
_module_dir = Path(__file__).resolve().parent
load_dotenv(_module_dir / ".env")
load_dotenv(_module_dir.parent / ".env")

logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────────────────────────────

SMTP_HOST_TLS  = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT_TLS  = int(os.getenv("SMTP_PORT_TLS", "587"))
SMTP_PORT_SSL  = int(os.getenv("SMTP_PORT_SSL", "465"))
SENDER_EMAIL   = os.getenv("EMAIL") or os.getenv("SENDER_EMAIL", "")
SENDER_NAME    = os.getenv("SENDER_NAME", "CIVICA Smart Civic Reporting")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD") or os.getenv("SMTP_PASSWORD", "")
MAX_RETRIES    = int(os.getenv("EMAIL_MAX_RETRIES", "3"))
RETRY_DELAY    = float(os.getenv("EMAIL_RETRY_DELAY_SECONDS", "2.0"))


def _make_html_body(plain_text: str) -> str:
    """
    Convert a plain-text email body into a styled HTML version.
    Preserves the separator lines and structure of the formal complaint template.
    """
    # Escape basic HTML characters
    import html
    escaped = html.escape(plain_text)

    # Style separator lines
    escaped = escaped.replace(
        "────────────────────────────────────────",
        "<hr style='border:none;border-top:1px solid #d1d5db;margin:12px 0'>"
    )

    # Wrap each line in a paragraph, handle blanks as spacers
    lines = escaped.split("\n")
    html_lines = []
    for line in lines:
        stripped = line.strip()
        if not stripped:
            html_lines.append("<br>")
        elif stripped.startswith("Subject:") or stripped.startswith("ISSUE TYPE:") or stripped.startswith("LOCATION:"):
            html_lines.append(f"<p style='margin:4px 0'><strong>{stripped}</strong></p>")
        elif stripped.startswith("COMPLAINT DETAILS:"):
            html_lines.append(f"<p style='margin:8px 0 4px 0'><strong style='color:#1e40af'>{stripped}</strong></p>")
        elif stripped.startswith("CIVICA"):
            html_lines.append(f"<p style='margin:4px 0;color:#6b7280;font-size:13px'>{stripped}</p>")
        else:
            html_lines.append(f"<p style='margin:4px 0'>{line}</p>")

    body_content = "\n".join(html_lines)

    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body {{ font-family: 'Segoe UI', Arial, sans-serif; background:#f9fafb; margin:0; padding:20px; }}
  .container {{ max-width:640px; margin:0 auto; background:#ffffff; border-radius:8px;
                border:1px solid #e5e7eb; overflow:hidden; }}
  .header {{ background:linear-gradient(135deg,#1e40af,#3b82f6); padding:24px 32px; text-align:center; }}
  .header h1 {{ color:#ffffff; margin:0; font-size:22px; letter-spacing:1px; }}
  .header p  {{ color:#bfdbfe; margin:6px 0 0; font-size:13px; }}
  .badge {{ display:inline-block; padding:3px 10px; border-radius:999px;
            font-size:12px; font-weight:600; letter-spacing:.5px; }}
  .badge-red  {{ background:#fee2e2; color:#dc2626; }}
  .body  {{ padding:24px 32px; color:#1f2937; font-size:15px; line-height:1.7; }}
  .footer {{ background:#f3f4f6; padding:16px 32px; font-size:12px; color:#6b7280;
             text-align:center; border-top:1px solid #e5e7eb; }}
  a {{ color:#2563eb; }}
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏛️ CIVICA</h1>
      <p>Smart Civic Issue Reporting System</p>
    </div>
    <div class="body">
{body_content}
    </div>
    <div class="footer">
      This is an automated notification from the CIVICA platform.<br>
      Please do not reply directly to this email.<br>
      &copy; {time.strftime('%Y')} CIVICA – Smart Civic Reporting System
    </div>
  </div>
</body>
</html>"""


def send_email(
    email_content: str,
    subject: str,
    to_email: str,
    html_content: Optional[str] = None,
    attachments: Optional[List[str]] = None,
    cc: Optional[List[str]] = None,
) -> str:
    """
    Send a formal complaint email.

    Args:
        email_content:  Plain-text body.
        subject:        Email subject line.
        to_email:       Recipient email address.
        html_content:   Optional HTML override. If None, auto-generated from email_content.
        attachments:    Optional list of absolute file paths to attach.
        cc:             Optional list of CC email addresses.

    Returns:
        A status string: "Email sent successfully!" or an error message.
    """
    if not SENDER_EMAIL or not EMAIL_PASSWORD:
        msg = "Email not configured: missing EMAIL / EMAIL_PASSWORD in environment."
        logger.error(msg)
        return f"Error: {msg}"

    # Build the MIME message
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"]    = f"{SENDER_NAME} <{SENDER_EMAIL}>"
    msg["To"]      = to_email
    if cc:
        msg["Cc"] = ", ".join(cc)

    # Attach plain text part
    msg.attach(MIMEText(email_content, "plain", "utf-8"))

    # Attach HTML part (browsers prefer the last part)
    final_html = html_content or _make_html_body(email_content)
    msg.attach(MIMEText(final_html, "html", "utf-8"))

    # Attach files if any
    if attachments:
        msg_with_files = MIMEMultipart("mixed")
        msg_with_files.attach(msg)
        for file_path in attachments:
            path = Path(file_path)
            if path.exists():
                with open(path, "rb") as f:
                    part = MIMEBase("application", "octet-stream")
                    part.set_payload(f.read())
                encoders.encode_base64(part)
                part.add_header("Content-Disposition", f'attachment; filename="{path.name}"')
                msg_with_files.attach(part)
        msg = msg_with_files  # type: ignore[assignment]

    all_recipients = [to_email] + (cc or [])
    last_error = None

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            # Try STARTTLS on port 587 first (preferred for Gmail/modern providers)
            try:
                with smtplib.SMTP(SMTP_HOST_TLS, SMTP_PORT_TLS, timeout=10) as server:
                    server.ehlo()
                    server.starttls()
                    server.ehlo()
                    server.login(SENDER_EMAIL, EMAIL_PASSWORD)
                    server.sendmail(SENDER_EMAIL, all_recipients, msg.as_string())
                logger.info(f"Email sent via TLS to {to_email} (attempt {attempt})")
                return "Email sent successfully!"
            except smtplib.SMTPException as tls_err:
                logger.warning(f"TLS failed ({tls_err}), trying SSL fallback…")
                # Fallback: SSL on port 465
                with smtplib.SMTP_SSL(SMTP_HOST_TLS, SMTP_PORT_SSL, timeout=10) as server:
                    server.login(SENDER_EMAIL, EMAIL_PASSWORD)
                    server.sendmail(SENDER_EMAIL, all_recipients, msg.as_string())
                logger.info(f"Email sent via SSL to {to_email} (attempt {attempt})")
                return "Email sent successfully!"

        except smtplib.SMTPAuthenticationError as e:
            error_msg = (
                "Authentication failed. Ensure you are using a Gmail App Password "
                "(Settings → Security → 2-Step Verification → App Passwords). "
                f"Detail: {e}"
            )
            logger.error(error_msg)
            return f"Error: {error_msg}"  # No retry on auth errors

        except Exception as e:
            last_error = e
            logger.warning(f"Email attempt {attempt}/{MAX_RETRIES} failed: {e}")
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_DELAY * attempt)

    return f"Error: Failed to send email after {MAX_RETRIES} attempts. Last error: {last_error}"


def test_email_connection() -> dict:
    """
    Test SMTP connectivity and credentials without sending an email.
    Returns a dict with 'success', 'method', and 'message' keys.
    """
    if not SENDER_EMAIL or not EMAIL_PASSWORD:
        return {"success": False, "method": None, "message": "EMAIL or EMAIL_PASSWORD not set in environment."}

    # Try TLS
    try:
        with smtplib.SMTP(SMTP_HOST_TLS, SMTP_PORT_TLS, timeout=8) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(SENDER_EMAIL, EMAIL_PASSWORD)
        return {"success": True, "method": "TLS", "message": f"Connected to {SMTP_HOST_TLS}:{SMTP_PORT_TLS} via STARTTLS."}
    except smtplib.SMTPAuthenticationError as e:
        return {"success": False, "method": "TLS", "message": f"Auth failed: {e}"}
    except Exception as e:
        pass

    # Try SSL fallback
    try:
        with smtplib.SMTP_SSL(SMTP_HOST_TLS, SMTP_PORT_SSL, timeout=8) as server:
            server.login(SENDER_EMAIL, EMAIL_PASSWORD)
        return {"success": True, "method": "SSL", "message": f"Connected to {SMTP_HOST_TLS}:{SMTP_PORT_SSL} via SSL."}
    except smtplib.SMTPAuthenticationError as e:
        return {"success": False, "method": "SSL", "message": f"Auth failed: {e}"}
    except Exception as e:
        return {"success": False, "method": "SSL", "message": f"Connection failed: {e}"}
