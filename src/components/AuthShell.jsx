import PressMachine from '../art/PressMachine';

export default function AuthShell({ title, children }) {
  return (
    <div className="relative overflow-hidden bg-pink">
      <div className="wrap py-10 pb-[210px] sm:py-14 sm:pb-[300px]">
        <div className="relative z-10 mx-auto max-w-[560px] rounded-sheet bg-white p-6 sm:p-9">
          <h1 className="text-[34px] sm:text-[40px]">{title}</h1>
          {children}
        </div>
      </div>
      <PressMachine className="absolute inset-x-0 bottom-0 h-[190px] w-full sm:h-[280px]" />
    </div>
  );
}
