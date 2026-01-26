import "./Legend.css";

type Props = {
  label: string;
  count: number;
};

export default function Legend({ label, count }: Props) {
  return (
    <div
      className="legend"
      onMouseDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="legend__title">Legenda</div>

      <div className="legend__line">
        <span className="legend__key">Typ:</span>
        <span className="legend__value">{label}</span>
      </div>

      <div className="legend__line">
        <span className="legend__key">Liczba obiektów:</span>
        <span className="legend__value">{count}</span>
      </div>
    </div>
  );
}