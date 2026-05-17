import React, { useState, useEffect } from 'react';
import { TrendingUp, CheckCircle2, Award, Shield } from 'lucide-react';

const ImpactStatCard = ({ icon, label, value, subtext, color = 'var(--primary-blue)' }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    const targetValue = typeof value === 'string' ? parseFloat(value.replace(/[^\d.]/g, '')) || 0 : value;
    const duration = 1500;
    const steps = 60;
    const increment = targetValue / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= targetValue) {
        setDisplayValue(targetValue);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  const formatValue = (val) => {
    if (typeof value === 'string' && value.includes('k')) {
      return `${Math.floor(val)}k`;
    }
    if (typeof value === 'string' && value.includes('%')) {
      return `${Math.floor(val)}%`;
    }
    return Math.floor(val).toLocaleString();
  };

  return (
    <div
      className="card"
      style={{
        padding: 'var(--space-6)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
        transition: 'all var(--transition-base)',
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0)' : 'translateY(10px)',
        animation: 'fadeIn var(--transition-base) ease-out'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: 'var(--radius-lg)',
            background: `${color}15`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: color
          }}
        >
          {icon}
        </div>
        {typeof value === 'string' && value.includes('%') && (
          <div
            style={{
              fontSize: 'var(--font-size-2xl)',
              fontWeight: 'var(--font-weight-bold)',
              color: color,
              lineHeight: 1
            }}
          >
            {formatValue(displayValue)}
          </div>
        )}
      </div>
      <div>
        <div
          style={{
            fontSize: 'var(--font-size-3xl)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--text-primary)',
            lineHeight: 1,
            marginBottom: 'var(--space-2)'
          }}
        >
          {typeof value === 'string' && value.includes('%') ? formatValue(displayValue) : formatValue(displayValue)}
        </div>
        <div
          style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--text-secondary)',
            fontWeight: 'var(--font-weight-medium)'
          }}
        >
          {label}
        </div>
        {subtext && (
          <div
            style={{
              fontSize: 'var(--font-size-xs)',
              color: 'var(--text-tertiary)',
              marginTop: 'var(--space-1)'
            }}
          >
            {subtext}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImpactStatCard;

