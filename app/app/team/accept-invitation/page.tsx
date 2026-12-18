
import AcceptInvitationClient from "./accept-invitation-client";

type PageProps = {
  searchParams: Promise<{
    token?: string;
  }>;
};

export default async function AcceptInvitationPage({
  searchParams,
}: PageProps) {
  const { token } = await searchParams;

  return <AcceptInvitationClient token={token ?? ""} />;
}
