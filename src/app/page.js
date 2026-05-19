'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  useEffect(() => { router.replace('/employee'); }, [router]);
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh', background:'var(--bg-primary)' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:'48px', marginBottom:'16px' }}>🎯</div>
        <h1 style={{ fontSize:'24px', fontWeight:700 }}>AtomQuest Goal Tracker</h1>
        <p style={{ color:'var(--text-muted)', marginTop:'8px' }}>Loading...</p>
      </div>
    </div>
  );
}
