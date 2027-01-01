import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface PageContainerProps {
  children: ReactNode;
  maxWidth?: 'default' | 'wide' | 'narrow';
  className?: string;
}

const widthClasses = {
  default: 'max-w-[1360px]',
  wide: 'max-w-[1600px]',
  narrow: 'max-w-[960px]',
};

export function PageContainer({
  children,
  maxWidth = 'default',
  className,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        'nf-animate-panel-in mx-auto w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-7',
        widthClasses[maxWidth],
        className,
      )}
    >
      {children}
    </div>
  );
}
