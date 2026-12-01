"""The regional scenario end to end on the backend (the browser test covers the screens)."""
from sqlmodel import select

from app import models as m

from conftest import login


def pid_of(session, name):
    session.expire_all()
    return session.exec(select(m.InstallRequest).where(m.InstallRequest.name == name)).first().project_id


def validate_all(client, pm, fin, pid):
    for x in client.get(f"/api/finance/payments?project_id={pid}&status=pending", headers=pm).json():
        assert client.post(f"/api/finance/payments/{x['id']}/validate", headers=fin).status_code == 200


def test_regional_scenario(client, session):
    admin, pm, fin = login(client, "E20"), login(client, "E01"), login(client, "E21")
    assert client.post("/api/admin/scenario/events/p5", headers=pm).status_code == 403  # administrator only
    sousse = client.get("/api/projects/A00010/planning", headers=pm).json()
    assert sousse["key"] == "waiting_group" and "100 km radius" in sousse["reason"]

    assert client.post("/api/admin/scenario/events/p5", headers=admin).status_code == 200
    assert client.post("/api/admin/scenario/events/p5", headers=admin).status_code == 409  # only once
    p5 = pid_of(session, "Ahmed Trabelsi")
    validate_all(client, pm, fin, p5)
    st = client.get(f"/api/projects/{p5}/planning", headers=pm).json()
    assert st["key"] == "blocked_payment" and "30%" in st["reason"]

    client.post("/api/admin/scenario/events/p6", headers=admin)
    p6 = pid_of(session, "Mohamed Ben Salem")
    validate_all(client, pm, fin, p6)
    assert client.get(f"/api/projects/{p6}/planning", headers=pm).json()["key"] == "independent"
    titles = [n["title"] for n in client.get("/api/notifications", headers=pm).json()]
    assert "New installation project ready for planning: Cité Ennour, Sidi Bouzid" in titles or any("ready for planning" in t for t in titles)

    before = client.get("/api/clock", headers=pm).json()["today"]
    client.post("/api/admin/scenario/advance", headers=admin, json={"days": 7})
    after = client.get("/api/clock", headers=pm).json()["today"]
    assert after > before
    client.post("/api/admin/scenario/events/p7", headers=admin)
    p7 = pid_of(session, "Sami Gharbi")
    validate_all(client, pm, fin, p7)
    reg = client.get("/api/regions", headers=pm).json()
    g = next(x for x in reg["groups"] if x["status"] == "proposed")
    assert {x["project_id"] for x in g["members"]} == {"A00010", p7}  # P5 (30%) not included
    r = client.post(f"/api/regions/groups/{g['group_id']}/decide", headers=pm, json={"approve": True})
    assert r.status_code == 200, r.text
    assert client.get("/api/projects/A00010/planning", headers=pm).json()["key"] == "grouped"
    assert client.get(f"/api/projects/{p5}/planning", headers=pm).json()["key"] == "blocked_payment"
    session.expire_all()
    assert session.exec(select(m.StockReservation).where(m.StockReservation.project_id == p7)).first()
    m.set_offset_days(0)
