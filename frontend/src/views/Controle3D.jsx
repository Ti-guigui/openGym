import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUI } from '../store/useUI.js'
import { CATALOGUE, BODYPARTS } from '../lib/exercises.js'
import { exerciseNameFor, instrFor, t } from '../lib/i18n.js'
import { anim3dOf } from '../lib/mannequin3d.js'
import { CLE, avisDe, lireAvis, listeControle, noter, texteACorriger } from '../lib/controle-3d.js'
import { BuiltinMedia } from '../components/Media.jsx'
import Mannequin3D from '../components/Mannequin3D.jsx'
import Icon from '../components/Icon.jsx'
import { Button, Segmented } from '../components/ui.jsx'
import '../admin.css'
import './Controle3D.css'

// Ti Guigui FIT, espace d'administration : l'animation 2D et l'animation 3D côte à côte, un exercice
// après l'autre, avec un avis « bon » ou « à corriger ». En français seulement, comme AdminComptes.
const FILTRES = [{ value: 'reste', label: 'À voir' }, { value: 'douteux', label: 'Douteux' }, { value: 'corriger', label: 'À corriger' }, { value: 'bon', label: 'Bons' }]

export default function Controle3D() {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const [avis, setAvis] = useState(() => { try { return lireAvis(localStorage.getItem(CLE)) } catch { return {} } })
  const [filtre, setFiltre] = useState('reste')
  const [bp, setBp] = useState('')
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const [note, setNote] = useState('')
  const liste = useMemo(() => listeControle(CATALOGUE, avis, { filtre, bp, q, nom: exerciseNameFor }), [avis, filtre, bp, q])
  const total = useMemo(() => CATALOGUE.filter(anim3dOf).length, [])
  const [vus, mauvais] = useMemo(() => { const v = CATALOGUE.map(e => avisDe(avis, e)).filter(Boolean); return [v.length, v.filter(x => x === 'corriger').length] }, [avis])
  const pos = Math.min(i, Math.max(0, liste.length - 1)), ex = liste[pos]
  const id = ex?.id
  useEffect(() => { setNote(avis[id]?.n || '') }, [id])   // eslint-disable-line

  const garder = suite => {
    setAvis(suite)
    try { localStorage.setItem(CLE, JSON.stringify(suite)) } catch { toast('Avis non enregistré : le stockage de cet appareil est plein ou bloqué') }
  }
  const aller = n => setI(Math.max(0, Math.min(liste.length - 1, pos + n)))
  const donner = v => {
    const suite = noter(avis, ex, v, v === 'corriger' ? note : '')
    garder(suite)
    // la fiche notée quitte la liste : la suivante prend sa place. Sinon on avance.
    if (listeControle([ex], suite, { filtre }).length) aller(1); else setI(pos)
  }
  const copier = () => {
    const texte = texteACorriger(CATALOGUE, avis, exerciseNameFor)
    if (!texte) return toast('Aucune animation à corriger pour l’instant')
    Promise.resolve(navigator.clipboard?.writeText(texte)).then(() => toast('Liste copiée, colle-la dans la conversation'), () => toast('Copie impossible sur cet appareil'))
  }
  const changer = f => v => { f(v); setI(0) }

  return <div className="narrow c3d">
    <div className="hdr">
      <button className="iconbtn" data-back="/admin" onClick={() => nav('/admin', { replace: true })} aria-label="Retour"><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1 style={{ margin: 0 }}>Contrôle des animations</h1>
        <div className="sub">{vus} sur {total} contrôlées, {mauvais} à corriger</div></div>
      <button className="iconbtn" onClick={copier} aria-label="Copier la liste à corriger"><Icon name="share" /></button>
    </div>
    <Segmented options={FILTRES} value={filtre} onChange={changer(setFiltre)} />
    <div className="c3d-filtres">
      <input type="search" value={q} onChange={e => changer(setQ)(e.target.value)} placeholder="Nom ou numéro" aria-label="Chercher un exercice" />
      <select value={bp} onChange={e => changer(setBp)(e.target.value)} aria-label="Partie du corps">
        <option value="">Tout le corps</option>
        {BODYPARTS.map(b => <option key={b} value={b}>{t(b)}</option>)}
      </select>
    </div>
    {!ex ? <div className="card">Aucun exercice dans cette liste.</div> : <>
      <div className="card">
        <h2 className="c3d-nom">{exerciseNameFor(ex)}</h2>
        <div className="sub">N° {ex.id}, {pos + 1} sur {liste.length}</div>
        <div className="c3d-duo">
          <div><div className="c3d-leg">2D, la référence</div><BuiltinMedia key={'2d' + id} ex={ex} /></div>
          <div><div className="c3d-leg">3D</div><Mannequin3D key={'3d' + id} anim={anim3dOf(ex)} label={exerciseNameFor(ex)} /></div>
        </div>
        <textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Ce qui ne va pas (facultatif)" aria-label="Remarque" />
        <div className="c3d-avis">
          <Button icon="check" variant={avisDe(avis, ex) === 'bon' ? 'primary' : 'tinted'} onClick={() => donner('bon')}>Bon</Button>
          <Button icon="pencil" variant={avisDe(avis, ex) === 'corriger' ? 'primary' : 'tinted'} onClick={() => donner('corriger')}>À corriger</Button>
        </div>
        <div className="c3d-avis">
          <Button size="sm" icon="chevronLeft" disabled={pos === 0} onClick={() => aller(-1)}>Précédent</Button>
          <Button size="sm" icon="chevronRight" disabled={pos >= liste.length - 1} onClick={() => aller(1)}>Suivant</Button>
        </div>
      </div>
      <details className="card"><summary>Étapes de la fiche</summary>
        <ol>{(instrFor(ex) || []).map((s, n) => <li key={n}>{s}</li>)}</ol></details>
    </>}
  </div>
}
