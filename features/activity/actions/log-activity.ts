"use server";

export async function logActivity(
  _action: string,
  _message: string,
  _targetType?: string,
  _targetId?: number
) {
  // Activity logging disabled (no user identity in this build)
}
