import type { ToastConfig } from "react-native-toast-message";
import Icon from "~/components/Icon";
import Toast, { type AppToastProps } from "~/components/Toast";

const toastConfig: ToastConfig = {
  success: (props) => (
    <Toast
      {...props}
      props={props.props as AppToastProps | undefined}
      renderLeadingIcon={() => (
        <Icon
          name="Check"
          className="text-accent"
          size={20}
          strokeWidth={2.6}
        />
      )}
    />
  ),
  error: (props) => (
    <Toast
      {...props}
      props={props.props as AppToastProps | undefined}
      renderLeadingIcon={() => (
        <Icon name="TriangleAlert" className="text-danger" size={20} />
      )}
    />
  ),
  info: (props) => (
    <Toast
      {...props}
      props={props.props as AppToastProps | undefined}
      renderLeadingIcon={() => (
        <Icon name="Info" className="text-foreground" size={20} />
      )}
    />
  ),
};

export default toastConfig;
