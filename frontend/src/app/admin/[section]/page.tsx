import { AdminPage } from '@/components/AdminPage';
const allowed=['products','inventory','orders','customers'];
export default async function AdminSection({params}:{params:Promise<{section:string}>}){const {section}=await params;return <AdminPage section={allowed.includes(section)?section:'overview'}/>}

