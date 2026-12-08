import { useEffect, useRef, useState } from 'react';
import { Bow } from './Illustrations';
import Photo from './Photo';
import './dresscode.css';

const groups = [
  { title: 'Для неё', photos: [
    { file: 'dress-beige.jpg', alt: 'Бежевое вечернее платье на одно плечо', width: 900, height: 1500 },
    { file: 'dress-wine.jpg', alt: 'Винное вечернее платье с перчатками', width: 900, height: 1500 },
    { file: 'dress-olive.jpg', alt: 'Оливковое вечернее платье с драпировкой', width: 900, height: 1500 },
  ] },
  { title: 'Для него', photos: [
    { file: 'suit-black.jpg', alt: 'Чёрный костюм с белой рубашкой', width: 900, height: 1500 },
    { file: 'suit-wine.jpg', alt: 'Винный пиджак с чёрными брюками', width: 900, height: 1500 },
    { file: 'suit-olive.jpg', alt: 'Оливковый костюм с белой рубашкой', width: 900, height: 1500 },
  ] },
] as const;
type Photo = typeof groups[number]['photos'][number];

export default function DressCode() {
  const [selected, setSelected] = useState<Photo | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = dialog.current;
    if (!selected || !modal) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modal.showModal();
    return () => { modal.close(); document.body.style.overflow = previousOverflow; };
  }, [selected]);

  return <section id="dresscode" className="section dress-section">
    <div className="section-heading reveal"><span className="eyebrow">Красота в деталях</span><h2>Дресс-код</h2>
      <div className="dress-copy"><p>Мы очень ждём и готовимся к нашему незабываемому дню!</p>
        <p>Если вы хотите соответствовать цветовому оформлению нашей свадьбы, то оно представлено ниже. Но это на ваше усмотрение.</p></div>
    </div>
    <div className="palette reveal">{[['#25241f','Чёрный'],['#722936','Винный'],['#c4b5a3','Бежевый'],['#8b9164','Оливковый']].map(([color,label]) => <div className="palette-item" key={color}><span className="color-swatch" style={{ '--swatch': color } as React.CSSProperties}/><span>{label}</span></div>)}</div>
    <div className="dress-photo-gallery content-width reveal">{groups.map((group, index) => <div className="dress-photo-group" key={group.title}>
      {index === 1 && <Bow className="dress-photo-bow"/>}
      <h3>{group.title}</h3><div className="dress-photo-row">{group.photos.map(photo => <button type="button" className="dress-photo" key={photo.file} onClick={() => setSelected(photo)} aria-label={`Рассмотреть: ${photo.alt}`} aria-haspopup="dialog">
        <Photo file={`dresscode/${photo.file}`} alt={photo.alt} sizes="(max-width: 700px) 140px, 165px"/>
        <span aria-hidden="true">+</span>
      </button>)}</div>
    </div>)}</div>
    <p className="dress-photo-hint reveal">Нажмите на фото, чтобы рассмотреть образ.</p>
    <p className="dress-note reveal">Единственное — просим вас воздержаться от белого цвета:<br/><span>в нём будет невеста.</span></p>
    <dialog ref={dialog} className="dress-photo-dialog" aria-label="Просмотр фотографии образа" onCancel={() => setSelected(null)} onClose={() => setSelected(null)} onClick={event => { if (event.target === event.currentTarget) setSelected(null); }}>
      {selected && <div className="dress-photo-preview"><button type="button" className="dress-photo-close" aria-label="Закрыть фотографию" onClick={() => setSelected(null)}>×</button>
        <Photo file={`dresscode/${selected.file}`} alt={selected.alt} sizes="(max-width: 600px) 90vw, 600px" eager/>
      </div>}
    </dialog>
  </section>;
}
