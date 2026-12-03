import { ImageResponse } from 'next/og';
import { siteConfig } from '@/data/site';
import { profile } from '@/data/profile';

export const alt = `${profile.name || siteConfig.name} — ${profile.role} | Full Stack Developer Portfolio`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Generated social card: a server-rack motif with the DEV OS identity. */
export default function OpenGraphImage() {
  const rack = (x, lit) => (
    <div
      key={x}
      style={{
        position: 'absolute',
        top: 70,
        left: x,
        width: 92,
        height: 490,
        borderRadius: 10,
        border: '2px solid rgba(148,163,184,0.18)',
        background: 'linear-gradient(180deg, #0e1828, #080d17)',
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        padding: '16px 12px',
      }}
    >
      {Array.from({ length: 17 }, (_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 18, borderRadius: 3, background: 'rgba(148,163,184,0.07)', padding: '0 6px' }}>
          <div style={{ width: 5, height: 5, borderRadius: 3, background: (i + lit) % 3 === 0 ? '#22D3EE' : '#3B82F6', opacity: (i * 7 + lit) % 5 === 0 ? 0.25 : 0.95 }} />
          <div style={{ width: 5, height: 5, borderRadius: 3, background: '#60A5FA', opacity: (i + lit) % 4 === 0 ? 0.95 : 0.2 }} />
          <div style={{ flex: 1, height: 3, borderRadius: 2, background: 'rgba(148,163,184,0.18)' }} />
        </div>
      ))}
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#05080F', fontFamily: 'sans-serif' }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', background: 'radial-gradient(70% 90% at 78% 40%, rgba(59,130,246,0.28), transparent 70%)' }} />
        {[700, 806, 912, 1018].map((x, i) => rack(x, i))}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', background: 'linear-gradient(90deg, #05080F 0%, #05080F 48%, rgba(5,8,15,0.55) 70%, rgba(5,8,15,0.2) 100%)' }} />
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', width: 760 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#94A3B8', fontSize: 24, letterSpacing: 6 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, border: '4px solid #60A5FA', display: 'flex' }} />
            DEV OS
          </div>
          <div style={{ marginTop: 28, fontSize: 70, fontWeight: 800, color: '#F8FAFC', lineHeight: 1.02, letterSpacing: -1 }}>{siteConfig.name}</div>
          {profile.name ? <div style={{ marginTop: 22, fontSize: 34, color: '#F8FAFC' }}>{profile.name}</div> : null}
          <div style={{ marginTop: 8, fontSize: 28, color: '#60A5FA' }}>{profile.role}</div>
          <div style={{ marginTop: 26, fontSize: 22, color: '#94A3B8' }}>{profile.tagline}</div>
        </div>
      </div>
    ),
    size,
  );
}
