(() => {
const C = window.NH_CONFIG || {};
const on = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
const sb = on ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
const DB = { on, user: null };
const lvl = x => Math.floor(x / 200) + 1;
const ok = r => { if (r.error) throw r.error; return r.data; };
DB.init = async () => { if (!on) return; const { data } = await sb.auth.getSession(); DB.user = data.session ? data.session.user : null; };
DB.signUp = async (email, password, name) => { const d = ok(await sb.auth.signUp({ email, password })); if (d.session) { DB.user = d.user; await DB.ensure(name || email.split('@')[0]); } return d; };
DB.signIn = async (email, password) => { const d = ok(await sb.auth.signInWithPassword({ email, password })); DB.user = d.user; return d; };
DB.guest = async () => { const d = ok(await sb.auth.signInAnonymously()); DB.user = d.user; await DB.ensure('Guest-' + Math.random().toString(36).slice(2, 6).toUpperCase()); return d; };
DB.signOut = async () => { await sb.auth.signOut(); DB.user = null; };
DB.ensure = async name => {
  const r = await sb.from('profiles').select('*').eq('id', DB.user.id).maybeSingle(); if (r.error) throw r.error; if (r.data) return r.data;
  const base = (name || 'Employee').slice(0, 16);
  for (let i = 0; i < 3; i++) {
    const ins = await sb.from('profiles').insert({ id: DB.user.id, username: i ? base.slice(0, 12) + '-' + Math.floor(Math.random() * 999) : base }).select().single();
    if (!ins.error) return ins.data; if (ins.error.code !== '23505') throw ins.error;
  }
  throw new Error('Username taken, try another.');
};
DB.profile = () => DB.ensure(DB.user.email ? DB.user.email.split('@')[0] : 'Guest-' + Math.random().toString(36).slice(2, 6).toUpperCase());
DB.codes = async () => ok(await sb.from('achievements').select('code')).map(r => r.code);
DB.games = async n => ok(await sb.from('games').select('mode,score,won,created_at').order('created_at', { ascending: false }).limit(n));
DB.patch = async o => ok(await sb.from('profiles').update(o).eq('id', DB.user.id));
DB.saveRun = async (run, P, newA) => {
  ok(await sb.from('games').insert(run));
  ok(await sb.from('profiles').update({ xp: P.xp, level: lvl(P.xp), games_played: P.runs, high_score: P.hi, wins: P.wins, best_reaction: P.bestRt || null, total_correct: P.correct, total_attempts: P.attempts, daily_done: P.daily || null }).eq('id', DB.user.id));
  if (newA.length) ok(await sb.from('achievements').upsert(newA.map(code => ({ user_id: DB.user.id, code })), { onConflict: 'user_id,code', ignoreDuplicates: true }));
};
DB.board = async weekly => {
  if (weekly) return ok(await sb.rpc('weekly_leaderboard')).map(r => ({ id: r.user_id, username: r.username, avatar: r.avatar, level: r.level, xp: r.week_xp, hi: r.week_best }));
  return ok(await sb.from('profiles').select('id,username,avatar,level,xp,high_score').gt('games_played', 0).order('xp', { ascending: false }).limit(50)).map(r => ({ id: r.id, username: r.username, avatar: r.avatar, level: r.level, xp: r.xp, hi: r.high_score }));
};
DB.rank = async xp => { const r = await sb.from('profiles').select('id', { count: 'exact', head: true }).gt('xp', xp).gt('games_played', 0); if (r.error) throw r.error; return r.count + 1; };
window.DB = DB;
})();
