import React from "react";
import { Pressable, TextInput, Text, View, Modal } from "react-native";
import * as Haptics from 'expo-haptics';
// UI entry point for BetVanta shared components

export * from './components/Button';
export * from './components/Card';
export * from './components/Sheet';
export * from './components/Badge';

function cx(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ");
}

type ButtonProps = React.ComponentProps<typeof Pressable> & {
  title: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

export function Button({ title, variant = "primary", size = "md", loading, className, onPress, ...rest }: ButtonProps & { className?: string }) {
  const base = "rounded-xl items-center justify-center active:opacity-90 disabled:opacity-50";
  const sizes: Record<string, string> = {
    sm: "px-3 py-2",
    md: "px-4 py-3",
    lg: "px-5 py-4"
  };
  const variants: Record<string, string> = {
    primary: "bg-brand text-black",
    secondary: "bg-surface text-text",
    outline: "border border-border text-text",
    ghost: "bg-transparent text-text",
    destructive: "bg-red-600 text-white"
  };
  return (
    <Pressable
      className={cx(base, sizes[size], variants[variant], className)}
      accessibilityRole="button"
      onPress={(e) => {
        try { Haptics.selectionAsync(); } catch {}
        onPress?.(e);
      }}
      {...rest}
    >
      <Text className="font-bold">{loading ? "…" : title}</Text>
    </Pressable>
  );
}

type InputProps = React.ComponentProps<typeof TextInput> & { label?: string; error?: string };
export function Input({ label, error, className, ...rest }: InputProps & { className?: string }) {
  return (
    <View className="gap-1">
      {label ? <Text className="text-text/80 text-xs">{label}</Text> : null}
      <TextInput className={cx("bg-surface border border-border rounded-xl px-4 py-3 text-text", className)} placeholderTextColor="#6b7280" {...rest} />
      {error ? <Text className="text-red-400 text-xs">{error}</Text> : null}
    </View>
  );
}

type CardProps = React.ComponentProps<typeof View> & { title?: string; description?: string };
export function Card({ title, description, className, children, ...rest }: CardProps & { className?: string }) {
  return (
    <View className={cx("bg-surface border border-border rounded-xl p-4", className)} {...rest}>
      {(title || description) ? (
        <View className="mb-2">
          {title ? <Text className="text-text font-semibold">{title}</Text> : null}
          {description ? <Text className="text-text/70 text-sm">{description}</Text> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

type BadgeProps = React.ComponentProps<typeof View> & { label: string; variant?: "default" | "success" | "warning" | "danger" };
export function Badge({ label, variant = "default", className, ...rest }: BadgeProps & { className?: string }) {
  const variants: Record<string, string> = {
    default: "bg-border text-text",
    success: "bg-emerald-600/20 text-emerald-400",
    warning: "bg-amber-600/20 text-amber-400",
    danger: "bg-red-600/20 text-red-400"
  };
  return (
    <View className={cx("px-2 py-1 rounded-lg", variants[variant], className)} {...rest}>
      <Text className="text-xs font-medium">{label}</Text>
    </View>
  );
}

type ModalSheetProps = React.ComponentProps<typeof View> & { visible: boolean; onClose?: () => void; title?: string };
export function ModalSheet({ visible, onClose, title, className, children, ...rest }: ModalSheetProps & { className?: string }) {
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <View className="flex-1 bg-black/50" />
      <View className={cx("absolute bottom-0 left-0 right-0 bg-background rounded-t-2xl p-4 border-t border-border", className)} {...rest}>
        {title ? <Text className="text-text font-semibold mb-2">{title}</Text> : null}
        {children}
      </View>
    </Modal>
  );
}

export { cx };
