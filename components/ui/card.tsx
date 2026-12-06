import * as React from 'react';
import {cn} from '@/lib/utils';
export const Card=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...props},ref)=><div ref={ref} className={cn('rounded-3xl border border-[#ECEEF4] bg-white text-[#1B1A1B] shadow-[0_6px_30px_rgba(34,32,48,0.025)]',className)} {...props}/>);
Card.displayName='Card';
export function CardHeader({className,...props}:React.HTMLAttributes<HTMLDivElement>){return <div className={cn('flex flex-col gap-2 p-6',className)} {...props}/>;}
export function CardTitle({className,...props}:React.HTMLAttributes<HTMLHeadingElement>){return <h2 className={cn('text-lg font-semibold tracking-tight',className)} {...props}/>;}
export function CardContent({className,...props}:React.HTMLAttributes<HTMLDivElement>){return <div className={cn('p-6 pt-0',className)} {...props}/>;}
