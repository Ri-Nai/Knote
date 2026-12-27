import NavLink, { type NavLinkProps } from '../NavLink';
import MacSidebarIcon from './MacSidebarIcon';

interface SideBarItems extends NavLinkProps {
  parentClassName: string;
  icon: string;
  content: string;
}

const SideBarItem = (props: SideBarItems) => {
  const { parentClassName, icon, content, className, ...link } = props;

  return (
    <NavLink
      {...link}
      className={`${parentClassName} ${className ?? ''} flex h-11 w-full shrink-0 cursor-pointer items-center overflow-hidden rounded-xl px-3 text-[17px] whitespace-nowrap outline-offset-1 last:mt-auto`}
    >
      {window.api.properties.platform === 'darwin' ? (
        <MacSidebarIcon name={icon} />
      ) : (
        <span aria-hidden className="material-icons-round icon mr-4 text-2xl">
          {icon}
        </span>
      )}
      <span>{content}</span>
    </NavLink>
  );
};

export default SideBarItem;
