from urllib.parse import urlsplit

from django.conf import settings
from django.urls import reverse

from openedx_filters import PipelineStep


class RedirectIdentityVerification(PipelineStep):
    """
    Redirect native Open edX IDV URLs to the
    identity verification plugin.
    """

    def run_filter(self, url):
        original = urlsplit(url)

        target = (
            settings.LMS_ROOT_URL.rstrip("/")
            + reverse("identity_verification:page")
        )

        if original.query:
            target += "?" + original.query

        return {"url": target}