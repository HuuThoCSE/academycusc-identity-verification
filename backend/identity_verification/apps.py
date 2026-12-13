from django.apps import AppConfig


class IdentityVerificationConfig(AppConfig):
    name = "identity_verification"
    verbose_name = "Identity Verification"

    plugin_app = {
        "url_config": {
            "lms.djangoapp": {
                "namespace": "identity_verification",
                "regex": r"^identity-verification/",
                "relative_path": "urls",
            },
        },
    }