package com.scorefull.user.auth;

import com.scorefull.user.UserResponse;

public record LoginResponse(
        String token,
        UserResponse user
) {
}
