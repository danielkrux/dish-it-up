import { useRouter } from "expo-router";
import { Alert, ScrollView, View } from "react-native";

import { ListGroup, ListItem, ListSection } from "~/components/list";
import { signOut } from "~/features/auth/auth.service";
import DeleteAccount from "~/features/settings/components/DeleteAccount";

export default function Settings() {
  const router = useRouter();

  function confirmSignOut() {
    Alert.alert(
      "Sign out?",
      "Your recipes and meal plans will be waiting when you sign back in.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          onPress: () => {
            signOut();
          },
        },
      ],
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 48,
      }}
    >
      <View className="gap-7">
        <ListSection title="Cookbook">
          <ListGroup>
            <ListItem
              icon="Tags"
              label="Manage categories"
              showChevron
              onPress={() => router.push("/settings/categories")}
            />
          </ListGroup>
        </ListSection>

        <ListSection title="About">
          <ListGroup>
            <ListItem
              icon="ShieldCheck"
              label="Privacy Policy"
              showChevron
              onPress={() => router.push("/settings/privacy-policy")}
            />
            <ListItem
              icon="FileText"
              label="Terms & Conditions"
              showChevron
              onPress={() => router.push("/settings/terms-conditions")}
            />
          </ListGroup>
        </ListSection>

        <ListSection title="Account">
          <ListGroup>
            <ListItem
              icon="LogOut"
              label="Sign out"
              showChevron
              onPress={confirmSignOut}
            />
            <DeleteAccount />
          </ListGroup>
        </ListSection>
      </View>
    </ScrollView>
  );
}
