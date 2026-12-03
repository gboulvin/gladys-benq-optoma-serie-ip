# BenQ / Optoma (série/IP)

Control BenQ and Optoma projectors over the local network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **BenQ / Optoma (série/IP)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Enable network control on the projector (or plug a serial-to-Ethernet bridge on its RS-232 port), then open the **Configuration** tab:

- **Brand**: Optoma or BenQ.
- **Address**: IP address or host name of the projector (or of its bridge).
- **TCP port**: 23 for Optoma, usually 8000 for a BenQ serial bridge.
- **Optoma projector ID**: the ID set in the projector menu (0 by default).
- **Refresh interval**: how often the projector is read (60 s minimum).

Click **Test the connection** to check it. Everything stays on your local network: no cloud, no account.

## Usage

Add the **projector** device from the discovery tab. It has four features: **Power** and **Picture mute** (controllable), **Input** and **Lamp hours** (read-only). In standby, most models only answer the power query, so the other values keep their last state.

## Scenes and dashboards

- **Triggers**: _Projector switched on or off_, _Input changed_ and _Projector unreachable_. They fire from what the poll observes (for instance a change made with the remote control), never from a command sent by Gladys, so a scene cannot loop.
- **Actions**: _Switch the projector on or off_, _Select the projector input_ (HDMI 1, HDMI 2, VGA) and _Refresh the projector status_.
- **Widget**: _Projector_ shows the state, input and lamp hours, with buttons to power on/off and switch to HDMI 1 or 2.

Input codes can differ between models: if an input does not switch, check your model's protocol manual.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-benq-optoma-serie-ip/issues).
