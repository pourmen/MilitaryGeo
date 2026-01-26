import "./StyleControls.css";

export type LayerStyle = {
  color: string;
  weight: number;
  fillOpacity: number;
};

type Props = {
  style: LayerStyle;
  onChange: (next: LayerStyle) => void;
};

export default function StyleControls({ style, onChange }: Props) {
  return (
    <div
      className="styleControls"
      onMouseDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="styleControls__title">Styl warstwy</div>

      <div className="styleControls__block">
        <div className="styleControls__label">Kolor:</div>
        <input
          className="styleControls__color"
          type="color"
          value={style.color}
          onChange={(e) => onChange({ ...style, color: e.target.value })}
        />
      </div>

      <div className="styleControls__block">
        <div className="styleControls__label">Grubość: {style.weight}</div>
        <input
          className="styleControls__range"
          type="range"
          min={1}
          max={10}
          step={1}
          value={style.weight}
          onChange={(e) => onChange({ ...style, weight: Number(e.target.value) })}
        />
      </div>

      <div className="styleControls__block">
        <div className="styleControls__label">
          Przezroczystość: {style.fillOpacity}
        </div>
        <input
          className="styleControls__range"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={style.fillOpacity}
          onChange={(e) =>
            onChange({ ...style, fillOpacity: Number(e.target.value) })
          }
        />
      </div>
    </div>
  );
}