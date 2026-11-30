import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

type InvitationEmailProps = {
  parentName: string;
  childName: string;
  daycareName: string;
  invitationCode: string;
  activationUrl: string;
  acceptInvitationUrl: string;
};

export default function InvitationEmail({
  parentName,
  childName,
  daycareName,
  invitationCode,
  activationUrl,
  acceptInvitationUrl,
}: InvitationEmailProps) {
  const displayName = parentName || "there";

  return (
    <Html>
      <Head />
      <Preview>
        You&apos;ve been invited to follow {childName}&apos;s day at{" "}
        {daycareName}
      </Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={heading}>Welcome to {daycareName}!</Heading>
          <Text style={text}>Hi {displayName},</Text>
          <Text style={text}>
            You&apos;ve been invited to follow <strong>{childName}</strong>
            &apos;s day at <strong>{daycareName}</strong>. Use the code below to
            activate your account:
          </Text>
          <Section style={codeSection}>
            <Text style={codeLabel}>Your invitation code</Text>
            <Text style={code}>{invitationCode}</Text>
          </Section>
          <Text style={text}>
            This code expires in 7 days. Click the link below to get started:
          </Text>
          <Link href={activationUrl} style={button}>
            Activate your account
          </Link>
          <Text style={text}>
            <strong>Already have an account?</strong> Sign in and use the code above, or{" "}
            <Link href={acceptInvitationUrl} style={link}>
              accept the invitation directly
            </Link>.
          </Text>
          <Text style={footerText}>
            If you didn&apos;t expect this email, you can safely ignore it.
          </Text>
          <Text style={footerText}>— {daycareName}</Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: "#FBF4EC",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
};

const container = {
  backgroundColor: "#FFFFFF",
  margin: "0 auto",
  padding: "40px 32px",
  borderRadius: "16px",
  maxWidth: "480px",
};

const heading = {
  fontSize: "24px",
  fontWeight: 700,
  color: "#3F362E",
  marginBottom: "24px",
};

const text = {
  fontSize: "15px",
  lineHeight: "1.6",
  color: "#6E6359",
  marginBottom: "16px",
};

const codeSection = {
  backgroundColor: "#FBF1D6",
  border: "1.5px dashed #E6D08A",
  borderRadius: "16px",
  padding: "20px",
  textAlign: "center" as const,
  margin: "24px 0",
};

const codeLabel = {
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "0.7px",
  color: "#A88526",
  marginBottom: "8px",
};

const code = {
  fontSize: "28px",
  fontWeight: 700,
  letterSpacing: "6px",
  color: "#8A7234",
  margin: 0,
};

const button = {
  display: "block",
  backgroundColor: "#F4977E",
  color: "#FFFFFF",
  fontSize: "15px",
  fontWeight: 700,
  textDecoration: "none",
  borderRadius: "12px",
  padding: "14px 24px",
  textAlign: "center" as const,
  margin: "24px 0",
};

const link = {
  color: "#B85540",
  fontWeight: 600,
  textDecoration: "underline",
};

const footerText = {
  fontSize: "13px",
  color: "#94887B",
  marginBottom: "4px",
};
