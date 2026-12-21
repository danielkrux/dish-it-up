import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import Markdown from "react-native-markdown-display";

import Button from "~/components/Button";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "~/theme/typography";
import { fetchFile } from "~/utils/storage";

export type LegalDocumentViewProps = {
  queryKey: string;
  url: string;
};

export function LegalDocumentView({ queryKey, url }: LegalDocumentViewProps) {
  const appTheme = useAppTheme();
  const { data, isLoading, isError, refetch } = useQuery([queryKey], () =>
    fetchFile(url),
  );

  const markdownStyles = useMemo(
    () =>
      StyleSheet.create({
        body: {
          color: appTheme.colors.foreground,
          fontFamily: fontFamilies.body,
          fontSize: 16,
          lineHeight: 26,
        },
        heading1: {
          color: appTheme.colors.foreground,
          fontFamily: fontFamilies.display,
          fontSize: 28,
          lineHeight: 34,
          marginTop: 8,
          marginBottom: 12,
        },
        heading2: {
          color: appTheme.colors.foreground,
          fontFamily: fontFamilies.display,
          fontSize: 22,
          lineHeight: 28,
          marginTop: 24,
          marginBottom: 8,
        },
        heading3: {
          color: appTheme.colors.foreground,
          fontFamily: fontFamilies.bodyBold,
          fontSize: 18,
          lineHeight: 24,
          marginTop: 18,
          marginBottom: 6,
        },
        strong: {
          fontFamily: fontFamilies.bodyBold,
          color: appTheme.colors.foreground,
        },
        link: {
          color: appTheme.colors.accent,
        },
        paragraph: {
          marginTop: 0,
          marginBottom: 12,
        },
        bullet_list_icon: {
          color: appTheme.colors.accent,
        },
        ordered_list_icon: {
          color: appTheme.colors.accent,
          fontFamily: fontFamilies.bodyBold,
        },
        hr: {
          backgroundColor: appTheme.colors.border,
          height: 1,
          marginVertical: 20,
        },
        blockquote: {
          backgroundColor: appTheme.colors.surface,
          borderColor: appTheme.colors.accent,
          borderLeftWidth: 3,
          borderRadius: 8,
          paddingHorizontal: 14,
          paddingVertical: 10,
          marginVertical: 12,
        },
      }),
    [appTheme.colors],
  );

  if (isLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color={appTheme.colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-6 gap-3">
        <Text variant="subheading" className="text-center">
          Couldn’t load document
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          Check your connection and try again.
        </Text>
        <Button
          label="Try again"
          variant="secondary"
          fullWidth={false}
          className="mt-2"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 48,
      }}
    >
      <Markdown style={markdownStyles}>{data ?? ""}</Markdown>
    </ScrollView>
  );
}

export default LegalDocumentView;
