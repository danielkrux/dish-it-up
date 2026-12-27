import { Alert } from "react-native";
import Toast from "react-native-toast-message";

import { ListItem } from "~/components/list";
import { deleteAccount } from "~/features/auth/auth.service";

function DeleteAccount() {
  async function handleDeleteAccount() {
    try {
      await deleteAccount();
      Toast.show({
        type: "success",
        text1: "Account deleted",
        text2: "We're sorry to see you go",
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Could not confirm account deletion. Please try again.",
      });
    }
  }

  function handleShowConfirmation() {
    Alert.alert(
      "Delete account?",
      "This permanently deletes your account and all of its data, including recipes, meal plans, and groceries. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete account",
          style: "destructive",
          onPress: handleDeleteAccount,
        },
      ],
    );
  }

  return (
    <ListItem
      icon="UserRoundX"
      label="Delete account"
      tone="danger"
      showChevron
      onPress={handleShowConfirmation}
    />
  );
}

export default DeleteAccount;
