/**
 * Client-side API functions for messaging.
 */

/**
 * Fetch the conversation list. Pass `role` to disambiguate when the
 * caller knows which side the user is on (the dashboard does); leave
 * empty to let the server fall back to its preference order.
 *
 * Without the hint, a stale helper cookie left over from a test
 * helper account could hijack the employer-dashboard's conversation
 * list (and vice versa).
 */
export async function fetchConversations(role) {
  const url = role ? `/api/conversations?role=${encodeURIComponent(role)}` : '/api/conversations';
  const res = await fetch(url);
  if (res.status === 401) return { conversations: [] };
  return res.json();
}

export async function fetchMessages(conversationId, page = 1, role) {
  const params = new URLSearchParams({ conversation_id: conversationId, page: String(page) });
  if (role) params.set('role', role);
  const res = await fetch('/api/messages?' + params.toString());
  if (!res.ok) throw new Error('Failed to load messages');
  return res.json();
}

/**
 * The window of messages immediately OLDER than `before` (the created_at of
 * the oldest message already on screen). Returns the same shape as
 * fetchMessages, oldest-first, plus `hasMore` for whether the thread reaches
 * back further still.
 *
 * The caller merges by id rather than concatenating: the cursor is inclusive
 * server-side, so the message it names comes back with the window.
 */
export async function fetchOlderMessages(conversationId, before, role) {
  const params = new URLSearchParams({ conversation_id: conversationId, before });
  if (role) params.set('role', role);
  const res = await fetch('/api/messages?' + params.toString());
  if (!res.ok) throw new Error('Failed to load older messages');
  return res.json();
}

export async function sendMessage(conversationId, content, role) {
  const url = role ? `/api/messages?role=${encodeURIComponent(role)}` : '/api/messages';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversation_id: conversationId, content }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || 'Failed to send message');
    err.code = body.error;
    err.max = body.max;
    throw err;
  }

  // Returns { message, translationFailed }
  return res.json();
}

/**
 * Start a new conversation as an employer with a given helper.
 * Returns { conversation_id, existed }.
 * On failure throws an Error whose `.code` is the server error string
 * (e.g. 'email_not_verified') so callers can show the right prompt.
 */
export async function startConversation(helperRef) {
  const res = await fetch('/api/conversations?role=employer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ helper_ref: helperRef }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || 'Failed to start conversation');
    err.code = body.error;
    throw err;
  }

  return res.json();
}

/**
 * Start a new conversation as a helper with a given employer.
 * Returns { conversation_id, existed }.
 */
export async function startConversationAsHelper(employerRef) {
  const res = await fetch('/api/conversations?role=helper', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employer_ref: employerRef }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || 'Failed to start conversation');
    err.code = body.error;
    throw err;
  }

  return res.json();
}

/** Move a conversation out of the inbox, or back into it. */
export async function archiveConversation(conversationId, archived, role) {
  const res = await fetch(`/api/conversations?role=${encodeURIComponent(role)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversation_id: conversationId, archived }),
  });
  if (!res.ok) throw new Error('Failed to archive conversation');
  return res.json();
}

/**
 * Hide a conversation from the caller's own list.
 */
export async function deleteConversation(conversationId, role) {
  const params = new URLSearchParams({ conversation_id: conversationId });
  if (role) params.set('role', role);
  const res = await fetch('/api/conversations?' + params.toString(), {
    method: 'DELETE',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to delete conversation');
  }
  return res.json();
}

export async function markAsRead(conversationId, role) {
  const url = role ? `/api/messages?role=${encodeURIComponent(role)}` : '/api/messages';
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversation_id: conversationId }),
  });

  if (!res.ok) throw new Error('Failed to mark as read');
  return res.json();
}
