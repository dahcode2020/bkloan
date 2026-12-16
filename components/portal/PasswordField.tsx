'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import {useId,useState,type InputHTMLAttributes} from 'react';
import {Eye,EyeOff} from 'lucide-react';

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>,'type'|'id'|'children'>{label:string;}
export default function PasswordField({label,className,...props}:PasswordFieldProps){
 const { t: tr } = useI18n();
 const id=useId();const[visible,setVisible]=useState(false);
 return <div className="hf-password-field"><label htmlFor={id}>{tr(label)}</label><div className="hf-password-control"><input {...props} id={id} type={visible?'text':'password'} className={className}/><button type="button" className="hf-password-toggle" aria-label={tr(visible?'Masquer le mot de passe':'Afficher le mot de passe')} title={tr(visible?'Masquer le mot de passe':'Afficher le mot de passe')} aria-pressed={visible} aria-controls={id} disabled={props.disabled} onClick={()=>setVisible(value=>!value)}>{tr(visible?<EyeOff size={19} aria-hidden="true"/>:<Eye size={19} aria-hidden="true"/>)}</button></div></div>;
}
