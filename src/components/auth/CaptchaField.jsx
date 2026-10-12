import React, { useEffect, useState } from 'react';
import { api } from '../../context/AppContext';

export default function CaptchaField({ onChange, refreshKey = 0 }) {
  const [question, setQuestion] = useState('Menyiapkan verifikasi keamanan…');
  const [answer, setAnswer] = useState('');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true; setAnswer(''); onChange('');
    api('/api/auth/captcha').then(d => { if (active) setQuestion(d.question); }).catch(e => { if (active) setQuestion(e.message); });
    return () => { active = false; };
  }, [version, refreshKey]);
  return <div className="rounded-[8px] bg-[#F4F4F5] p-3 space-y-2">
    <label className="block text-[13px] font-medium" htmlFor="captcha-answer">{question}</label>
    <div className="flex gap-2"><input id="captcha-answer" inputMode="numeric" value={answer} onChange={e => { setAnswer(e.target.value); onChange(e.target.value); }} required className="h-11 min-w-0 flex-1 rounded-[8px] border border-[#E4E4E7] bg-white px-3" placeholder="Jawaban" />
      <button type="button" className="text-[12px] text-[#0F766E] px-2" onClick={() => setVersion(v => v + 1)}>Ganti soal</button></div>
  </div>;
}
