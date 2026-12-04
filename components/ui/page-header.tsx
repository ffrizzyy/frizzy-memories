import { Icon, type IconName } from "./icon";

export function PageHeader({
  title,
  icon,
}: {
  title: string;
  icon: IconName;
}) {
  return (
    <header className="site-page-header">
      <h1 className="site-page-title">{title}</h1>
      <span className="site-page-icon" aria-hidden="true">
        <Icon name={icon} className="h-5 w-5" />
      </span>
    </header>
  );
}
