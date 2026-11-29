"use client";

import { use } from "react";
import { BookingMessagePanel } from "@/components/bookings/booking-message-panel";
import { useWorkspaceBasePath } from "@/lib/hooks/use-workspace-base";

export default function PhotographerBookingMessagesPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const workspaceBase = useWorkspaceBasePath();
  const { bookingId } = use(params);
  return <BookingMessagePanel bookingId={bookingId} backHref={`${workspaceBase}/bookings/${bookingId}`} />;
}
