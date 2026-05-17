import React from 'react';

/**
 * Empty State Component
 * Professional empty state with icon and call-to-action
 */
const EmptyState = ({
    icon: Icon,
    title,
    description,
    action,
    actionLabel
}) => {
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: 'var(--space-16) var(--space-6)',
                minHeight: '400px',
                animation: 'fadeIn var(--transition-base) ease-out'
            }}
        >
            {Icon && (
                <div
                    style={{
                        width: '100px',
                        height: '100px',
                        borderRadius: 'var(--radius-full)',
                        background: 'linear-gradient(135deg, var(--primary-blue-light), var(--gray-100))',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 'var(--space-8)',
                        color: 'var(--primary-blue)',
                        boxShadow: '0 8px 16px rgba(26, 115, 232, 0.1)',
                        border: '1px solid rgba(26, 115, 232, 0.2)',
                        animation: 'scaleIn var(--transition-slow) ease-out'
                    }}
                >
                    <Icon size={48} />
                </div>
            )}

            <h3
                style={{
                    color: 'var(--text-primary)',
                    fontSize: 'var(--font-size-2xl)',
                    fontWeight: 'var(--font-weight-bold)',
                    marginBottom: 'var(--space-3)',
                    fontFamily: 'var(--font-family-display)'
                }}
            >
                {title}
            </h3>

            {description && (
                <p
                    style={{
                        color: 'var(--text-secondary)',
                        fontSize: 'var(--font-size-base)',
                        marginBottom: 'var(--space-8)',
                        maxWidth: '400px',
                        lineHeight: 'var(--line-height-relaxed)'
                    }}
                >
                    {description}
                </p>
            )}

            {action && actionLabel && (
                <button
                    onClick={action}
                    className="btn btn-primary"
                    style={{
                        animation: 'slideUp var(--transition-base) ease-out 200ms both'
                    }}
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
};

export default EmptyState;
                className="text-secondary mb-4"
                style={{
                    maxWidth: '400px',
                    color: 'var(--text-secondary)'
                }}
            >
                {description}
            </p>

            {action && actionLabel && (
                <button
                    className="btn btn-primary"
                    onClick={action}
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
};

export default EmptyState;
