// Keeps one broken screen from taking the whole app down. A game that throws shows this card instead of a blank
// window; the rest of the app (menus, history, other games) keeps working and nothing saved is touched.
import { Component, type ReactNode } from 'react';

interface P { children: ReactNode; resetKey: string; lang: 'tr' | 'en'; onHome: () => void }
interface S { error: Error | null }
export class ErrorBoundary extends Component<P, S> {
  state: S = { error: null };
  static getDerivedStateFromError(error: Error): S { return { error }; }
  componentDidCatch(error: Error) { try { console.error('[screen error]', error); } catch { /* ignore */ } }
  componentDidUpdate(prev: P) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null }); }
  render() {
    const { error } = this.state; if (!error) return this.props.children;
    const tr = this.props.lang === 'tr';
    return (
      <div className="panel col eb-card" role="alert">
        <b>{tr ? 'Bu ekranda bir hata oluştu' : 'Something went wrong on this screen'}</b>
        <p className="muted">{tr ? 'Diğer ekranlar çalışmaya devam ediyor; kayıtlı skorların, geçmişin ve ayarların etkilenmedi.' : 'The rest of the app keeps working; your saved scores, history and settings are untouched.'}</p>
        <code className="eb-msg">{String(error.message || error).slice(0, 300)}</code>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn primary" onClick={() => this.setState({ error: null })}>{tr ? 'Yeniden dene' : 'Try again'}</button>
          <button className="btn ghost" onClick={() => { this.setState({ error: null }); this.props.onHome(); }}>{tr ? 'Ana sayfaya dön' : 'Back to home'}</button>
        </div>
      </div>
    );
  }
}
