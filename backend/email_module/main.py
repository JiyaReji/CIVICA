import tempfile
import os
import subprocess
import sys
from generate_email import generate_email
from email_sender import send_email

# Take structured inputs
issue_type = input("Enter the issue type (e.g., pothole): ")
location = input("Enter the location: ")
to_email = input("Receiver Mail id: ")
subject = input("Enter the subject: ")

# Generate email body (NO subject inside)
email_text = generate_email(issue_type, location)

print("\n" + "="*60)
print("Generated Email:")
print("="*60)
print(email_text)
print("="*60)

# Editing option
while True:
    edit_choice = input("\nDo you want to edit this email? (yes/no): ").strip().lower()
    
    if edit_choice in ['yes', 'y']:
        # Create a temporary file with the email content
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False, encoding='utf-8') as temp_file:
            temp_file.write(email_text)
            temp_file_path = temp_file.name
        
        try:
            # Open the file in the default system editor
            print(f"\nOpening email in your default text editor...")
            print("Edit the email, save the file, and close the editor when done.")
            print("-" * 60)
            
            # Determine the default editor based on OS
            if sys.platform == 'win32':
                # Windows: use notepad or default editor
                os.startfile(temp_file_path)
            elif sys.platform == 'darwin':
                # macOS: use open command
                subprocess.run(['open', '-t', temp_file_path])
            else:
                # Linux: try to use default editor or fallback to nano
                editor = os.environ.get('EDITOR', 'nano')
                subprocess.run([editor, temp_file_path])
            
            # Wait for user to finish editing
            input("\nPress Enter after you have saved and closed the editor...")
            
            # Read the edited content
            with open(temp_file_path, 'r', encoding='utf-8') as edited_file:
                email_text = edited_file.read().strip()
            
            print("\n" + "="*60)
            print("Updated Email:")
            print("="*60)
            print(email_text)
            print("="*60)
            
        except Exception as e:
            print(f"\nError opening editor: {e}")
            print("Falling back to manual editing...")
            print("\nEnter your edited email content.")
            print("(Type 'END' on a new line when you're done editing)")
            print("-" * 60)
            
            edited_lines = []
            while True:
                line = input()
                if line.strip() == 'END':
                    break
                edited_lines.append(line)
            
            email_text = '\n'.join(edited_lines)
            
            print("\n" + "="*60)
            print("Updated Email:")
            print("="*60)
            print(email_text)
            print("="*60)
        
        finally:
            # Clean up the temporary file
            try:
                os.unlink(temp_file_path)
            except:
                pass
        
    elif edit_choice in ['no', 'n']:
        break
    else:
        print("Please enter 'yes' or 'no'.")
        continue

# Final confirmation before sending
while True:
    confirm = input("\nDo you want to send this email? (yes/no): ").strip().lower()
    
    if confirm in ['yes', 'y']:
        print("\nSending email...")
        status = send_email(email_text, subject, to_email)
        print(status)
        break
    elif confirm in ['no', 'n']:
        print("Email sending cancelled.")
        break
    else:
        print("Please enter 'yes' or 'no'.")
