import React from 'react';

/**
 * Professional User Avatar Component
 * Displays user initials or profile image
 */
const UserAvatar = ({ user, size = 'md', className = '' }) => {
    const sizeClasses = {
        sm: 'avatar-sm',
        md: '',
        lg: 'avatar-lg',
        xl: 'avatar-xl'
    };

    const getInitials = (name) => {
        if (!name) return '?';
        const parts = name.split(' ');
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    const getUserName = () => {
        if (user?.full_name) return user.full_name;
        if (user?.username) return user.username;
        return 'User';
    };

    return (
        <div className={`avatar ${sizeClasses[size]} ${className}`}>
            {user?.profile_image ? (
                <img src={user.profile_image} alt={getUserName()} />
            ) : (
                <span>{getInitials(getUserName())}</span>
            )}
        </div>
    );
};

export default UserAvatar;
