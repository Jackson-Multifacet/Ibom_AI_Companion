def serialize_user_profile(profile):
    return {
        "id": profile.firebase_uid,
        "name": profile.display_name,
        "avatar": profile.avatar_url,
        "bio": profile.bio,
        "lga": profile.lga,
        "role": profile.role,
        "isOnline": profile.is_online
    }

def serialize_tribe(tribe):
    return {
        "id": str(tribe.id),
        "name": tribe.name,
        "description": tribe.description,
        "members": tribe.member_count,
        "avatarBg": tribe.avatar_bg
    }

def serialize_buddy_request(req):
    return {
        "id": str(req.id),
        "fromUser": serialize_user_profile(req.from_user),
        "timestamp": req.created_at.isoformat()
    }
