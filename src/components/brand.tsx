import Image from 'next/image';
import registry from '../../public/brand/manifest.json';
export function Brand({mascot=false}:{mascot?:boolean}){const asset=mascot?registry.mascot:registry.logo;return <Image src={asset.path} alt={asset.alt} width={mascot?96:48} height={mascot?96:48} className={mascot?'mascot':'brand-mark'}/>;}
