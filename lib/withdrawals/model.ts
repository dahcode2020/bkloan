import {parseMinor} from '@/lib/group-finance/model';
const IBAN_LENGTHS:Record<string,number>={"AL":28,"AD":24,"AT":20,"AZ":28,"BH":22,"BE":16,"BA":20,"BR":29,"BG":22,"CR":22,"HR":21,"CY":28,"CZ":24,"DK":18,"DO":28,"TL":23,"EE":20,"FO":18,"FI":18,"FR":27,"GE":22,"DE":22,"GI":23,"GR":27,"GL":18,"GT":28,"HU":28,"IS":26,"IQ":23,"IE":22,"IL":23,"IT":27,"JO":30,"KZ":20,"XK":20,"KW":30,"LV":21,"LB":28,"LI":21,"LT":20,"LU":20,"MT":31,"MR":27,"MU":30,"MD":24,"MC":27,"ME":22,"NL":18,"MK":19,"NO":15,"PK":24,"PS":29,"PL":28,"PT":25,"QA":29,"RO":24,"LC":32,"SM":27,"ST":25,"SA":24,"RS":22,"SC":31,"SK":24,"SI":19,"ES":24,"SE":24,"CH":21,"TN":24,"TR":26,"UA":29,"AE":23,"GB":22,"VA":22,"VG":24,"SV":28,"BI":27,"DJ":27,"EG":29,"RU":33,"SD":18,"SO":23,"NI":28,"MN":20,"FK":18,"OM":23,"HN":28,"YE":30};
/** Country length/format/checksum checks only; never confirms a bank, account owner or transfer capability. */
export function normalizeIban(value:string){return value.replace(/\s/g,'').toUpperCase();}
export function validExternalIban(value:string){
 if(IBAN_LENGTHS[value.slice(0,2)]!==value.length||!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(value)||value.slice(2,4)==='00')return false;
 let remainder=0;
 for(const c of value.slice(4)+value.slice(0,4))for(const digit of /[A-Z]/.test(c)?String(c.charCodeAt(0)-55):c)remainder=(remainder*10+Number(digit))%97;
 return remainder===1;
}
export const validBic=(value:string)=>/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(value);
export const WITHDRAWAL_FIELDS=[['name','Nom et prénoms',150],['address','Adresse',500],['email','Email',254],['phone','Téléphone',30],['iban','IBAN du compte bancaire externe',34],['bic','Code BIC / SWIFT',11],['bank_name','Nom de la banque',150],['bank_address','Adresse de la banque',500]] as const;
export function remainingAfterWithdrawal(available:string,amount:string):string|null{
 const n=parseMinor(amount);return n?(BigInt(available)-BigInt(n)).toString():null;
}
