// নাম আর ঘর একসাথে
export default function Field({ id, label, ...props }) {
  return <div><label className="label" htmlFor={id}>{label}</label><input id={id} name={id} className="field" required {...props} /></div>;
}
