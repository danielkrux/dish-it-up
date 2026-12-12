import React from "react";
import Toast from "react-native-toast-message";
import ListButton from "~/components/ListButton";
import Modal from "~/components/Modal";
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
      Toast.show({ type: "error", text1: "Could not confirm account deletion. Please try again." });
    }
  }

  function handleShowConfirmation() {
    Modal.show({
      title: "Delete Account?",
      description:
        "This action cannot be undone. This will permanently delete your account and remove your data from our servers.",
      onConfirm: handleDeleteAccount,
    });
  }

  return (
    <ListButton
      label="Delete Account"
      onPress={handleShowConfirmation}
      icon="UserRoundX"
      className="mx-4 mt-12"
    />
  );
}

export default DeleteAccount;
