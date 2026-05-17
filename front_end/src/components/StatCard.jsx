import React from 'react';

/**
 * Professional Stat Card Component
 * Displays key metrics with animated counters and icons
 * Enterprise-grade styling with micro-interactions
 */
const StatCard = ({ icon: Icon, label, value, trend, color = 'primary', delay = 0 }) => {
  const [displayValue, setDisplayValue] = React.useState(0);

  React.useEffect(() => {
    const duration = 1200; // 1.2 second animation
    const steps = 40;
    const increment = value / steps;
    let current = 0;

    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        current += increment;
        if (current >= value) {
          setDisplayValue(value);
          clearInterval(interval);
        } else {
          setDisplayValue(Math.floor(current));
        }
      }, duration / steps);

      return () => clearInterval(interval);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  const colorMap = {
    primary: 'var(--primary-blue)',
    success: 'var(--severity-success)',
    warning: 'var(--severity-medium)',
    danger: 'var(--severity-critical)',
    info: 'var(--accent-blue)'
  };

  return (
    <div className="card" style={{
      animation: `fadeIn var(--transition-base) ease-out ${delay}ms both`,
      background: 'linear-gradient(135deg, var(--white) 0%, rgba(255, 255, 255, 0.5) 100%)',
      backdropFilter: 'blur(10px)',
      border: `1px solid ${colorMap[color]}15`,
      overflow: 'hidden',
      position: 'relative',
      transition: 'all var(--transition-base)',
      cursor: 'default'
    }}>
      <div style={{
        position: 'absolute',
        top: '-50%',
        right: '-50%',
        width: '200px',
        height: '200px',
        borderRadius: '50%',
        background: `${colorMap[color]}08`,
        transition: 'all var(--transition-slow)'
      }} />
      
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-5)' }}>
          <div 
            style={{ 
              background: `${colorMap[color]}15`,
              color: colorMap[color],
              width: '56px',
              height: '56px',
              borderRadius: 'var(--radius-lg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 4px 12px ${colorMap[color]}20`,
              transition: 'all var(--transition-base)',
              animation: 'slideInLeft var(--transition-base) ease-out'
            }}
          >
            {Icon && <Icon size={28} />}
          </div>
          {trend !== undefined && (
            <div 
              style={{ 
                color: trend > 0 ? 'var(--severity-success)' : 'var(--severity-critical)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-semibold)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: trend > 0 ? 'var(--success-bg)' : 'var(--error-bg)',
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-md)',
                animation: 'slideInRight var(--transition-base) ease-out'
              }}
            >
              <span style={{ fontSize: '18px' }}>{trend > 0 ? '↑' : '↓'}</span>
              {Math.abs(trend)}%
            </div>
          )}
        </div>

        <div style={{
          fontSize: 'var(--font-size-4xl)',
          fontWeight: 'var(--font-weight-bold)',
          color: 'var(--text-primary)',
          marginBottom: 'var(--space-2)',
          fontFamily: 'var(--font-family-display)',
          animation: 'slideUp var(--transition-slow) ease-out',
          letterSpacing: '-0.5px'
        }}>
          {displayValue.toLocaleString()}
        </div>

        <div style={{
          fontSize: 'var(--font-size-sm)',
          fontWeight: 'var(--font-weight-medium)',
          color: 'var(--text-secondary)',
          animation: 'fadeIn var(--transition-base) ease-out 200ms both'
        }}>
          {label}
        </div>
      </div>
    </div>
  );
};

export default StatCard;
