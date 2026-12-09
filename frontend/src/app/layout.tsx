import type { Metadata } from 'next';
import './globals.css';
import './product-enhancements.css';
import './catalog-layout-fix.css';
import './marketplace.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
export const metadata: Metadata = { title: 'NexaMart — Good finds, every day', description: 'Thoughtfully picked phones, computers, audio, gaming gear, and electronics accessories.' };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Header/><main>{children}</main><Footer/></body></html>}

