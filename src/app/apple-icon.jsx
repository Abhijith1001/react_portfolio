import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  const bar = (w, o) => ({ width: w, height: 15, borderRadius: 5, background: '#F8FAFC', opacity: o });
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#05080F' }}>
        <div
          style={{
            width: 128,
            height: 128,
            borderRadius: 32,
            border: '10px solid #60A5FA',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 12,
            padding: '0 22px',
            position: 'relative',
          }}
        >
          <div style={bar(74, 1)} />
          <div style={bar(56, 0.75)} />
          <div style={bar(36, 0.55)} />
          <div style={{ position: 'absolute', right: 18, bottom: 20, width: 18, height: 18, borderRadius: 9, background: '#22D3EE' }} />
        </div>
      </div>
    ),
    size,
  );
}
