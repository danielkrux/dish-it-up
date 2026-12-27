import { useLocalSearchParams } from "expo-router";
import React from "react";

import Text from "~/components/Text";

export default function SignUpSuccess() {
  const { email } = useLocalSearchParams();

  return (
    <>
      <Text className="mb-4" variant="heading">
        Check your email!
      </Text>
      <Text variant="body" className="mb-1 text-center max-w-xs">
        To confirm your email address, check the mail we sent to
      </Text>
      <Text variant="body" weight="bold">
        {email}
      </Text>
    </>
  );
}
