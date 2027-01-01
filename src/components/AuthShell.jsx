export default function AuthShell({ title, lead, children }) {
  return (
    <div className="bg-accent">
      <div className="wrap gap-section-s grid items-start gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div className="text-accent-ink">
          <h1 className="text-display-s">{title}</h1>
          <p className="lead mt-4">{lead}</p>
        </div>
        <div className="fill fill-white p-5 sm:p-9">{children}</div>
      </div>
    </div>
  );
}
