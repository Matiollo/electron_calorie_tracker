import React from 'react';
import { cn } from './utils';

function Card({ className, ...props }) {
  return (
    <div
      className={cn('bg-card text-card-foreground flex flex-col gap-6 rounded-xl border', className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }) {
  return (
    <div
      className={cn('grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 pt-6', className)}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }) {
  return <h4 className={cn('leading-none', className)} {...props} />;
}

function CardContent({ className, ...props }) {
  return (
    <div className={cn('px-6 [&:last-child]:pb-6', className)} {...props} />
  );
}

export { Card, CardHeader, CardTitle, CardContent };
