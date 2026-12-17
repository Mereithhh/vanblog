export default function (props: {
  children: any;
  sideBar: any;
  fullWidth?: boolean;
}) {
  if (props.fullWidth) {
    return <div className="w-full vanblog-main">{props.children}</div>;
  }
  return (
    <>
      <div className="flex mx-auto justify-center">
        <div className="min-w-0 flex-shrink flex-grow md:max-w-3xl xl:max-w-4xl w-full vanblog-main">
          {props.children}
        </div>
        <div
          className={`hidden lg:block lg:empty:hidden flex-shrink-0 flex-grow-0 vanblog-sider ${
            Boolean(props.sideBar) ? "w-[216px]" : ""
          }`}
        >
          {props.sideBar}
        </div>
      </div>
    </>
  );
}
