'use client';
import {useId,useState,type InputHTMLAttributes} from 'react';
import {Eye,EyeOff} from 'lucide-react';
import {useLanguage} from '@/components/i18n/LanguageProvider';

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>,'type'|'id'|'children'>{label:string;}
export default function PasswordField({label,className,...props}:PasswordFieldProps){
 const {t}=useLanguage();const id=useId();const[visible,setVisible]=useState(false);
 return <div className="hf-password-field"><label htmlFor={id}>{label}</label><div className="hf-password-control"><input {...props} id={id} type={visible?'text':'password'} className={className}/><button type="button" className="hf-password-toggle" aria-label={visible?t('hidePassword'):t('showPassword')} title={visible?t('hidePassword'):t('showPassword')} aria-pressed={visible} aria-controls={id} disabled={props.disabled} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={19} aria-hidden="true"/>:<Eye size={19} aria-hidden="true"/>}</button></div></div>;
}
