import React from 'react';

type BadgeProps = React.HTMLAttributes<HTMLDivElement> & {
    variant?: 'default' | 'success' | 'warning' | 'destructive';
};

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', className = '', children, ...props }) => {
    let variantStyles = 'bg-muted text-foreground border-border';
    let dotColor = 'bg-gray-400';
    if (variant === 'success') {
        variantStyles = 'bg-green-50 text-green-700 border-green-200';
        dotColor = 'bg-success';
    } else if (variant === 'warning') {
        variantStyles = 'bg-yellow-50 text-yellow-700 border-yellow-200';
        dotColor = 'bg-warning';
    } else if (variant === 'destructive') {
        variantStyles = 'bg-destructive-light text-destructive border-red-200';
        dotColor = 'bg-destructive';
    }

    return (
        <div
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${variantStyles} ${className}`}
            {...props}
        >
            <div className={`w-2 h-2 rounded-full mr-1.5 ${dotColor}`} />
            {children}
        </div>
    );
};
