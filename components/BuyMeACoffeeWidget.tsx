"use client";

import { useEffect } from "react";

const BMC_SCRIPT_SRC =
  "https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js";

export function BuyMeACoffeeWidget() {
  useEffect(() => {
    if (
      document.getElementById("bmc-wbtn") ||
      document.querySelector('script[data-name="BMC-Widget"]')
    ) {
      return;
    }

    const script = document.createElement("script");
    script.src = BMC_SCRIPT_SRC;
    script.async = true;
    script.setAttribute("data-name", "BMC-Widget");
    script.setAttribute("data-cfasync", "false");
    script.setAttribute("data-id", "focuswithyoussef");
    script.setAttribute("data-description", "Support me on Buy me a coffee!");
    script.setAttribute(
      "data-message",
      "Thank you For you Support! Really Appreciated !"
    );
    script.setAttribute("data-color", "#5F7FFF");
    script.setAttribute("data-position", "Right");
    script.setAttribute("data-x_margin", "18");
    script.setAttribute("data-y_margin", "18");

    // widget.prod.min.js registers its init on DOMContentLoaded, which has
    // usually already fired by the time React mounts this client component.
    script.onload = () => {
      if (
        document.readyState !== "loading" &&
        !document.getElementById("bmc-wbtn")
      ) {
        window.dispatchEvent(new Event("DOMContentLoaded"));
      }
    };

    document.head.appendChild(script);
  }, []);

  return null;
}
