import { createContext } from "react";
import { useSession } from "~/clients/auth";

type BetterAuthSession = ReturnType<typeof useSession>["data"];

type AuthContextValue = {
  session: BetterAuthSession;
  isLoading: boolean;
  user: NonNullable<BetterAuthSession>["user"] | undefined;
};

export const AuthContext = createContext<AuthContextValue>({
  user: undefined,
  isLoading: true,
  session: null,
});

const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const { data: session, isPending } = useSession();

  return (
    <AuthContext.Provider
      value={{
        user: session?.user,
        isLoading: isPending,
        session,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
