import React from 'react';

const skeletonStyle = {
  background: 'linear-gradient(90deg, var(--gray-200) 0%, var(--gray-100) 50%, var(--gray-200) 100%)',
  backgroundSize: '200% 100%',
  animation: 'shimmer 2s infinite',
  borderRadius: 'var(--radius-md)',
};

export const SkeletonCard = ({ height = 200 }) => (
  <div
    style={{
      ...skeletonStyle,
      height: `${height}px`,
      borderRadius: 'var(--radius-lg)',
    }}
  />
);

export const SkeletonText = ({ width = '100%', lines = 1 }) => (
  <div>
    {Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        style={{
          ...skeletonStyle,
          width: i === lines - 1 ? '80%' : width,
          height: '16px',
          marginBottom: i < lines - 1 ? 'var(--space-3)' : 0,
        }}
      />
    ))}
  </div>
);

export const SkeletonAvatar = ({ size = 40 }) => (
  <div
    style={{
      ...skeletonStyle,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: 'var(--radius-full)',
      flexShrink: 0,
    }}
  />
);

export const SkeletonStatCard = () => (
  <div className="card" style={{ padding: 'var(--space-6)', animation: 'fadeIn var(--transition-base) ease-out' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
      <SkeletonAvatar size={56} />
      <div style={{ ...skeletonStyle, width: '60px', height: '24px' }} />
    </div>
    <div style={{ ...skeletonStyle, width: '100%', height: '32px', marginBottom: 'var(--space-3)' }} />
    <div style={{ ...skeletonStyle, width: '60%', height: '16px' }} />
  </div>
);

export const SkeletonPostCard = () => (
  <div className="card" style={{ marginBottom: 'var(--space-6)', animation: 'fadeIn var(--transition-base) ease-out' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
      <SkeletonAvatar size={40} />
      <div style={{ flex: 1 }}>
        <div style={{ ...skeletonStyle, width: '30%', height: '16px', marginBottom: 'var(--space-2)' }} />
        <div style={{ ...skeletonStyle, width: '20%', height: '14px' }} />
      </div>
    </div>
    <SkeletonText lines={3} />
    <div style={{ ...skeletonStyle, height: '200px', marginTop: 'var(--space-4)', borderRadius: 'var(--radius-lg)' }} />
    <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
      <div style={{ ...skeletonStyle, width: '80px', height: '32px', borderRadius: 'var(--radius-md)' }} />
      <div style={{ ...skeletonStyle, width: '80px', height: '32px', borderRadius: 'var(--radius-md)' }} />
    </div>
  </div>
);

export const SkeletonDashboard = () => (
  <div>
    {/* Stats row */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--space-6)', marginBottom: 'var(--space-8)' }}>
      {[1, 2, 3, 4].map((i) => (
        <SkeletonStatCard key={i} />
      ))}
    </div>
    {/* Posts */}
    <div>
      {[1, 2, 3].map((i) => (
        <SkeletonPostCard key={i} />
      ))}
    </div>
  </div>
);

export default {
  SkeletonCard,
  SkeletonText,
  SkeletonAvatar,
  SkeletonStatCard,
  SkeletonPostCard,
  SkeletonDashboard
};

