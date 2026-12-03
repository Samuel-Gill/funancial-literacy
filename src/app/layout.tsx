import type {Metadata} from 'next';
import './globals.css';
import {RegisterWorker} from '@/components/register-worker';
export const metadata:Metadata={title:'Funancial Literacy | Make it Make Cents!',description:'Financial literacy learning for grades 1–5.',manifest:'/manifest.webmanifest'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><a className="skip" href="#main">Skip to content</a>{children}<RegisterWorker/></body></html>}
