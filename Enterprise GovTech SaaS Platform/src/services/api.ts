// API Service for Civica Frontend → FastAPI Backend
// Uses relative URLs so Vite proxy forwards to backend at :8000

const API_BASE = '/api';

export const API_ENDPOINTS = {
    // Auth
    LOGIN: `${API_BASE}/auth/login`,
    SIGNUP: `${API_BASE}/auth/signup`,
    ME: `${API_BASE}/auth/me`,
    // Posts / Feed
    FEED: `${API_BASE}/posts/`,
    CREATE_POST: `${API_BASE}/posts/create`,
    // Analytics
    ANALYTICS: `${API_BASE}/analytics/summary`,
    // Health
    HEALTH: `${API_BASE}/health`,
};

// ── Auth token ────────────────────────────────────────────────────────────────
function getAuthToken(): string | null {
    return localStorage.getItem('access_token');
}

// ── Generic fetch with auth ───────────────────────────────────────────────────
async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const token = getAuthToken();
    const headers: Record<string, string> = {
        ...(options.headers as Record<string, string> || {}),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    // Only set Content-Type for JSON bodies (not FormData)
    if (options.body && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, { ...options, headers });
    return response;
}

// ── Helper: parse error detail from FastAPI ───────────────────────────────────
async function parseError(res: Response, fallback: string): Promise<string> {
    try {
        const body = await res.json();
        if (typeof body === 'string') return body;
        if (body && typeof body === 'object') {
            const d = body.detail ?? body.message ?? body.error;
            if (typeof d === 'string') return d;
            if (Array.isArray(d)) {
                return d.map((x: any) => (x?.msg ?? x?.message ?? (typeof x === 'string' ? x : JSON.stringify(x)))).filter(Boolean).join('. ') || fallback;
            }
            if (d && typeof d === 'object') return (d as any).msg ?? (d as any).message ?? JSON.stringify(d);
            if (d) return String(d);
        }
        return fallback;
    } catch {
        try {
            const text = await res.text();
            return text || fallback;
        } catch {
            return fallback;
        }
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════════════════════════════════════════

export async function loginAPI(email: string, password: string) {
    const res = await apiFetch(API_ENDPOINTS.LOGIN, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error(await parseError(res, 'Login failed'));
    return res.json();
}

export async function signupAPI(data: {
    username: string;
    email: string;
    password: string;
    full_name?: string;
    phone_number?: string;
    city?: string;
    is_2fa_enabled?: boolean;
    privacy_anonymous?: boolean;
    privacy_show_name?: boolean;
}) {
    const res = await apiFetch(API_ENDPOINTS.SIGNUP, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await parseError(res, 'Signup failed'));
    return res.json();
}

export async function fetchCurrentUserAPI() {
    const res = await apiFetch(API_ENDPOINTS.ME);
    if (!res.ok) throw new Error('Failed to fetch user profile');
    return res.json();
}

export async function updateProfileAPI(data: {
    full_name?: string;
    phone_number?: string;
    city?: string;
    privacy_anonymous?: boolean;
    privacy_show_name?: boolean;
}) {
    const res = await apiFetch(API_ENDPOINTS.ME, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to update profile'));
    return res.json();
}

export async function uploadProfilePictureAPI(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const res = await apiFetch(`${API_BASE}/auth/me/profile-picture`, {
        method: 'POST',
        body: formData,
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to upload profile picture'));
    return res.json();
}

// ══════════════════════════════════════════════════════════════════════════════
// POSTS / FEED
// ══════════════════════════════════════════════════════════════════════════════

export async function fetchFeedAPI() {
    const res = await apiFetch(API_ENDPOINTS.FEED);
    if (!res.ok) throw new Error('Failed to fetch feed');
    return res.json();
}

export async function fetchPostAPI(postId: number) {
    const res = await apiFetch(`${API_BASE}/posts/${postId}`);
    if (!res.ok) throw new Error('Failed to fetch post');
    return res.json();
}

export async function createPostAPI(formData: FormData) {
    const res = await apiFetch(API_ENDPOINTS.CREATE_POST, {
        method: 'POST',
        body: formData,
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to create post'));
    return res.json();
}

export async function generateReportAPI(
    issueId: number,
    location: string,
    description?: string,
    issueType?: string
) {
    const body = new URLSearchParams({
        location,
        ...(description ? { description } : {}),
        ...(issueType ? { issue_type: issueType } : {}),
    });

    const res = await apiFetch(`${API_BASE}/posts/${issueId}/generate_report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to generate complaint email'));
    return res.json();
}

export async function finalizePostAPI(
    issueId: number,
    editedEmail: string,
    targetEmail: string,
    locationManual?: string
) {
    const body = new URLSearchParams({
        edited_email: editedEmail ?? "",
        target_email: targetEmail ?? "",
        ...(locationManual ? { location_manual: locationManual } : {}),
    });

    const res = await apiFetch(`${API_BASE}/posts/${issueId}/finalize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to send complaint email'));
    return res.json();
}

export async function reactToPostAPI(postId: number, reactionType: 'Like' | 'Dislike', username: string) {
    // Backend uses Form(...) so we must send application/x-www-form-urlencoded
    const body = new URLSearchParams({ reaction_type: reactionType, username });
    const res = await apiFetch(`${API_BASE}/posts/${postId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to react to post'));
    return res.json();
}

export async function voteOnPostAPI(postId: number, choice: string, username: string) {
    // Backend uses Form(...) so we must send application/x-www-form-urlencoded
    const body = new URLSearchParams({ choice, username });
    const res = await apiFetch(`${API_BASE}/posts/${postId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to submit vote'));
    return res.json();
}

export async function deletePostAPI(postId: number) {
    const res = await apiFetch(`${API_BASE}/posts/${postId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to delete post'));
    return res.json();
}

// ══════════════════════════════════════════════════════════════════════════════
// COMMENTS
// ══════════════════════════════════════════════════════════════════════════════

export async function fetchCommentsAPI(postId: number) {
    const res = await apiFetch(`${API_BASE}/comments/${postId}`);
    if (!res.ok) throw new Error('Failed to fetch comments');
    return res.json();
}

export async function addCommentAPI(postId: number, text: string, username: string) {
    // Backend reads text & username as query params
    const params = new URLSearchParams({ text, username });
    const res = await apiFetch(`${API_BASE}/comments/${postId}?${params.toString()}`, {
        method: 'POST',
    });
    if (!res.ok) throw new Error(await parseError(res, 'Failed to add comment'));
    return res.json();
}

// ══════════════════════════════════════════════════════════════════════════════
// ANALYTICS
// ══════════════════════════════════════════════════════════════════════════════

export async function fetchAnalyticsSummaryAPI() {
    const res = await apiFetch(API_ENDPOINTS.ANALYTICS);
    if (!res.ok) throw new Error('Failed to fetch analytics');
    return res.json();
}

// ══════════════════════════════════════════════════════════════════════════════
// HEALTH
// ══════════════════════════════════════════════════════════════════════════════

export async function healthCheckAPI(): Promise<boolean> {
    try {
        const res = await fetch(API_ENDPOINTS.HEALTH);
        return res.ok;
    } catch {
        return false;
    }
}
