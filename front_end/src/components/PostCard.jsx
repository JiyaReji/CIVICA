import React, { useState } from 'react';
import { User, MoreHorizontal, MapPin, CheckCircle2, Circle, ThumbsUp, ThumbsDown, MessageSquare, Share2, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { API_ENDPOINTS } from '../services/api';

export const getStatusBadgeStyle = (status) => {
    switch (status) {
        case 'Pending': return { bg: '#fff4e6', text: '#d9480f' };
        case 'In Progress': return { bg: '#e7f5ff', text: '#1971c2' };
        case 'Resolved': return { bg: '#ebfbee', text: '#2f9e44' };
        default: return { bg: 'var(--gray-100)', text: 'var(--text-secondary)' };
    }
};

const PostCard = ({
    issue_id,
    user,
    time,
    location,
    content,
    img,
    video_url,
    status,
    likes: initialLikes = 0,
    dislikes: initialDislikes = 0,
    poll_results: initialPoll = { "Resolved": 0, "Under Construction": 0, "Not Resolved": 0 },
    comments_count = 0,
    authUser
}) => {
    const [likes, setLikes] = useState(Number(initialLikes));
    const [dislikes, setDislikes] = useState(Number(initialDislikes));
    const [poll, setPoll] = useState(initialPoll || { "Resolved": 0, "Under Construction": 0, "Not Resolved": 0 });
    const [comments, setComments] = useState([]);
    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [isCommenting, setIsCommenting] = useState(false);
    const [userReaction, setUserReaction] = useState(null); // 'Like', 'Dislike', or null
    const [userVote, setUserVote] = useState(null); // Choice or null
    const [isVoting, setIsVoting] = useState(false);
    const [voteError, setVoteError] = useState(null);
    const [showMap, setShowMap] = useState(false);

    const handleReact = async (type) => {
        try {
            const formData = new FormData();
            formData.append('reaction_type', type);
            formData.append('username', authUser?.username || 'anonymous');

            const response = await fetch(`/api/posts/${issue_id}/react`, {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            if (response.ok) {
                // Toggle logic
                if (userReaction === type) {
                    // Remove reaction
                    if (type === 'Like') setLikes(prev => Math.max(0, prev - 1));
                    else setDislikes(prev => Math.max(0, prev - 1));
                    setUserReaction(null);
                } else {
                    // Add or switch reaction
                    if (userReaction) {
                        // Switch
                        if (type === 'Like') {
                            setLikes(prev => prev + 1);
                            setDislikes(prev => Math.max(0, prev - 1));
                        } else {
                            setLikes(prev => Math.max(0, prev - 1));
                            setDislikes(prev => prev + 1);
                        }
                    } else {
                        // Just add
                        if (type === 'Like') setLikes(prev => prev + 1);
                        else setDislikes(prev => prev + 1);
                    }
                    setUserReaction(type);
                }
            }
        } catch (err) {
            console.error('Failed to react:', err);
        }
    };

    const handleVote = async (choice) => {
        if (isVoting) return;
        setVoteError(null);
        setIsVoting(true);
        try {
            const formData = new FormData();
            formData.append('choice', choice);
            formData.append('username', authUser?.username || 'anonymous');

            const response = await fetch(API_ENDPOINTS.POST_VOTE(issue_id), {
                method: 'POST',
                body: formData
            });
            const data = response.ok ? null : await response.json().catch(() => ({}));
            if (!response.ok) {
                setVoteError(data?.detail || (Array.isArray(data?.detail) ? data.detail[0]?.msg : 'Vote failed'));
                return;
            }
            // If already voted for this, no UI change needed
            if (userVote === choice) return;

            setPoll(prev => {
                const newPoll = { ...prev };
                if (userVote) {
                    newPoll[userVote] = Math.max(0, (newPoll[userVote] || 0) - 1);
                }
                newPoll[choice] = (newPoll[choice] || 0) + 1;
                return newPoll;
            });
            setUserVote(choice);
        } catch (err) {
            console.error('Failed to vote:', err);
            setVoteError('Network error. Please try again.');
        } finally {
            setIsVoting(false);
        }
    };

    const fetchComments = async () => {
        if (!showComments) {
            try {
                const response = await fetch(`/api/comments/${issue_id}`);
                const data = await response.json();
                if (Array.isArray(data)) {
                    setComments(data);
                }
            } catch (err) {
                console.error('Failed to fetch comments:', err);
            }
        }
        setShowComments(!showComments);
    };

    const handleAddComment = async () => {
        if (!commentText.trim()) return;
        setIsCommenting(true);
        try {
            const response = await fetch(`/api/comments/${issue_id}?text=${encodeURIComponent(commentText)}&username=${encodeURIComponent(authUser?.username || 'anonymous')}`, {
                method: 'POST'
            });
            if (response.ok) {
                setCommentText('');
                // Refresh comments
                const res = await fetch(`/api/comments/${issue_id}`);
                const data = await res.json();
                setComments(data);
            }
        } catch (err) {
            console.error('Failed to add comment:', err);
        } finally {
            setIsCommenting(false);
        }
    };

    const totalVotes = Object.values(poll).reduce((a, b) => a + b, 0);

    return (
        <div className="card" style={{
            marginBottom: 'var(--space-6)',
            overflow: 'hidden',
            transition: 'all var(--transition-base)',
            animation: 'fadeIn var(--transition-base) ease-out'
        }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
            }}
        >
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 'var(--space-5)',
                borderBottom: '1px solid var(--gray-200)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <div style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: 'var(--radius-full)',
                        background: 'linear-gradient(135deg, var(--primary-blue), var(--accent-blue))',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'var(--font-weight-semibold)',
                        fontSize: 'var(--font-size-base)',
                        boxShadow: 'var(--shadow-sm)'
                    }}>
                        {user?.[0]?.toUpperCase() || <User size={20} />}
                    </div>
                    <div>
                        <p style={{
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--text-tertiary)',
                            marginBottom: '2px',
                            fontWeight: 'var(--font-weight-medium)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                        }}>Reported by</p>
                        <h3 style={{
                            fontSize: 'var(--font-size-base)',
                            fontWeight: 'var(--font-weight-semibold)',
                            color: 'var(--text-primary)',
                            marginBottom: 'var(--space-1)'
                        }}>{user}</h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <p style={{
                                fontSize: 'var(--font-size-xs)',
                                color: 'var(--text-tertiary)'
                            }}>{time}</p>
                            {status && (
                                <span style={{
                                    padding: '2px 10px',
                                    borderRadius: '20px',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    background: getStatusBadgeStyle(status).bg,
                                    color: getStatusBadgeStyle(status).text
                                }}>
                                    {status}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <button style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 'var(--space-2)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-tertiary)',
                    transition: 'all var(--transition-fast)'
                }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--gray-100)';
                        e.currentTarget.style.color = 'var(--text-primary)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--text-tertiary)';
                    }}
                >
                    <MoreHorizontal size={20} />
                </button>
            </div>
            <div style={{ padding: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {/* Text Box */}
                <div style={{
                    padding: 'var(--space-4)',
                    background: 'var(--gray-50)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--gray-200)',
                }}>
                    <p style={{
                        margin: 0,
                        fontSize: 'var(--font-size-base)',
                        lineHeight: 'var(--line-height-relaxed)',
                        color: 'var(--text-primary)'
                    }}>{content}</p>
                </div>
                {/* Media Box */}
                {(img || video_url) && (
                    <div style={{
                        padding: 'var(--space-2)',
                        background: 'var(--white)',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid var(--gray-100)',
                        overflow: 'hidden'
                    }}>
                        {img && (
                            <img
                                src={img}
                                alt="Post"
                                style={{
                                    width: '100%',
                                    borderRadius: 'var(--radius-md)',
                                    display: 'block',
                                    objectFit: 'cover',
                                    maxHeight: '400px'
                                }}
                            />
                        )}
                        {video_url && (
                            <video
                                src={`/${video_url}`}
                                controls
                                style={{
                                    width: '100%',
                                    borderRadius: 'var(--radius-md)',
                                    display: 'block',
                                    maxHeight: '400px',
                                    background: '#000'
                                }}
                            />
                        )}
                    </div>
                )}
                <div>
                    <div 
                        onClick={() => setShowMap(!showMap)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-2)',
                            color: showMap ? 'var(--primary-blue)' : 'var(--text-secondary)',
                            fontSize: 'var(--font-size-sm)',
                            padding: 'var(--space-2) var(--space-3)',
                            background: showMap ? 'var(--primary-blue-light)' : 'var(--gray-50)',
                            borderRadius: 'var(--radius-md)',
                            width: 'fit-content',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            border: showMap ? '1px solid var(--primary-blue)' : '1px solid transparent'
                        }}
                    >
                        <MapPin size={16} color="currentColor" />
                        <span style={{ fontWeight: showMap ? 600 : 500 }}>{location}</span>
                        {showMap ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>

                    {showMap && (
                        <div style={{ marginTop: '12px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--gray-200)', position: 'relative', height: '250px', animation: 'fadeIn 0.3s ease-out' }}>
                            <iframe
                                width="100%"
                                height="100%"
                                style={{ border: 0, display: 'block' }}
                                loading="lazy"
                                allowFullScreen
                                referrerPolicy="no-referrer-when-downgrade"
                                src={`https://maps.google.com/maps?width=100%25&height=250&hl=en&q=${encodeURIComponent(location)}&t=&z=14&ie=UTF8&iwloc=B&output=embed`}
                            ></iframe>
                            <a 
                                href={`https://maps.google.com/?q=${encodeURIComponent(location)}`}
                                target="_blank" 
                                rel="noopener noreferrer"
                                style={{ 
                                    position: 'absolute', top: '12px', left: '12px', 
                                    background: 'white', padding: '8px 14px', 
                                    borderRadius: '8px', fontSize: '14px', 
                                    fontWeight: 700, color: '#1a73e8', 
                                    textDecoration: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                    display: 'flex', alignItems: 'center', gap: '6px',
                                    transition: 'background 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#f8f9fa'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                            >
                                Maps <ExternalLink size={16} />
                            </a>
                        </div>
                    )}
                </div>

                {/* Poll Section */}
                <div style={{ background: 'var(--light-blue)', padding: '15px', borderRadius: '10px', marginTop: '10px' }}>
                    <h4 style={{ fontSize: '14px', marginBottom: '10px', fontWeight: 600 }}>Community Poll: Is this resolved?</h4>
                    {voteError && (
                        <div style={{ fontSize: '12px', color: '#c0392b', marginBottom: '8px' }}>{voteError}</div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', opacity: isVoting ? 0.7 : 1, pointerEvents: isVoting ? 'none' : 'auto' }}>
                        {['Resolved', 'Under Construction', 'Not Resolved'].map(choice => {
                            const count = poll[choice] || 0;
                            const percentage = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
                            return (
                                <div key={choice}
                                    onClick={() => handleVote(choice)}
                                    style={{
                                        position: 'relative',
                                        height: '35px',
                                        background: 'white',
                                        borderRadius: '6px',
                                        overflow: 'hidden',
                                        cursor: isVoting ? 'wait' : 'pointer',
                                        border: userVote === choice ? '1px solid #27ae60' : '1px solid var(--gray-medium)',
                                        transition: 'all 0.2s ease'
                                    }}>
                                    <div style={{
                                        position: 'absolute',
                                        left: 0, top: 0, bottom: 0,
                                        width: `${percentage}%`,
                                        background: userVote === choice ? 'rgba(39, 174, 96, 0.2)' : 'rgba(52, 152, 219, 0.2)',
                                        transition: 'width 0.3s ease'
                                    }} />
                                    <div style={{
                                        position: 'relative',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        height: '100%',
                                        padding: '0 12px',
                                        fontSize: '13px',
                                        color: userVote === choice ? '#27ae60' : 'var(--text-dark)',
                                        fontWeight: userVote === choice ? 600 : 400
                                    }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            {userVote === choice ? <CheckCircle2 size={14} color="#27ae60" /> : <Circle size={14} color="var(--gray-medium)" />}
                                            {choice}
                                        </span>
                                        <span style={{ color: userVote === choice ? '#27ae60' : 'var(--text-light)', fontWeight: 600 }}>{count}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div style={{
                display: 'flex',
                padding: 'var(--space-4) var(--space-5)',
                borderTop: '1px solid var(--gray-200)',
                gap: 'var(--space-4)',
                background: 'var(--gray-50)'
            }}>
                <button
                    onClick={() => handleReact('Like')}
                    style={{
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        cursor: 'pointer',
                        color: userReaction === 'Like' ? 'var(--primary-blue)' : 'var(--text-secondary)',
                        transition: 'all var(--transition-fast)',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: userReaction === 'Like' ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)'
                    }}
                    onMouseEnter={(e) => {
                        if (userReaction !== 'Like') {
                            e.currentTarget.style.background = 'var(--gray-200)';
                        }
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                    }}
                >
                    <ThumbsUp size={18} color={userReaction === 'Like' ? 'var(--primary-blue)' : 'currentColor'} />
                    <span>{likes}</span>
                </button>
                <button
                    onClick={() => handleReact('Dislike')}
                    style={{
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        cursor: 'pointer',
                        color: userReaction === 'Dislike' ? 'var(--severity-critical)' : 'var(--text-secondary)',
                        transition: 'all var(--transition-fast)',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: userReaction === 'Dislike' ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)'
                    }}
                    onMouseEnter={(e) => {
                        if (userReaction !== 'Dislike') {
                            e.currentTarget.style.background = 'var(--gray-200)';
                        }
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                    }}
                >
                    <ThumbsDown size={18} color={userReaction === 'Dislike' ? 'var(--severity-critical)' : 'currentColor'} />
                    <span>{dislikes}</span>
                </button>
                <button
                    onClick={fetchComments}
                    style={{
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        cursor: 'pointer',
                        color: showComments ? 'var(--primary-blue)' : 'var(--text-secondary)',
                        transition: 'all var(--transition-fast)',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: showComments ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)'
                    }}
                    onMouseEnter={(e) => {
                        if (!showComments) {
                            e.currentTarget.style.background = 'var(--gray-200)';
                        }
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                    }}
                >
                    <MessageSquare size={18} />
                    <span>{comments_count}</span>
                </button>
                <button
                    style={{
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        cursor: 'pointer',
                        color: 'var(--text-secondary)',
                        marginLeft: 'auto',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        transition: 'all var(--transition-fast)'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--gray-200)';
                        e.currentTarget.style.color = 'var(--primary-blue)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                    }}
                >
                    <Share2 size={18} />
                </button>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div style={{ padding: '0 20px 20px', borderTop: '1px solid var(--gray-medium)', background: '#fcfcfc' }}>
                    <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Add a comment..."
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            style={{ flex: 1, borderRadius: '20px', fontSize: '14px', padding: '8px 15px' }}
                        />
                        <button
                            className="btn btn-primary"
                            disabled={isCommenting}
                            onClick={handleAddComment}
                            style={{ borderRadius: '20px', padding: '5px 20px', fontSize: '13px' }}
                        >
                            Post
                        </button>
                    </div>
                    <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        {comments.length > 0 ? comments.map(c => (
                            <div key={c.id} style={{ display: 'flex', gap: '10px' }}>
                                <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'var(--gray-medium)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold' }}>
                                    {c.author[0].toUpperCase()}
                                </div>
                                <div style={{ background: 'white', padding: '10px 15px', borderRadius: '15px', flex: 1, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                                    <h5 style={{ fontSize: '13px', marginBottom: '3px', color: 'var(--primary-blue)' }}>{c.author}</h5>
                                    <p style={{ fontSize: '13px', color: 'var(--text-dark)' }}>{c.text}</p>
                                </div>
                            </div>
                        )) : (
                            <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-light)', padding: '10px' }}>No comments yet.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PostCard;
