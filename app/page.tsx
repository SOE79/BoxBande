import {configured,identity,boot} from '@/lib/auth';import {db,Problem} from '@/lib/storage';import Access from '@/components/access';
export const dynamic='force-dynamic';
export default async function Page(){if(!configured())return <Access mode="config"/>;try{const {user}=await identity();return <h1>Willkommen, {user.name}</h1>}catch(e){if(!(e instanceof Problem))return <Access mode="unavailable"/>;try{return <Access mode={await db.read(boot)?'login':'setup'}/>}catch{return <Access mode="unavailable"/>}}}
