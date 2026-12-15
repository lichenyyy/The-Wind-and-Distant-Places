#include "ValleyProps.h"
#include "Components/BoxComponent.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"

AValleyCluster::AValleyCluster()
{
    Instances=CreateDefaultSubobject<UHierarchicalInstancedStaticMeshComponent>(TEXT("Plants"));
    SetRootComponent(Instances);
    Instances->SetMobility(EComponentMobility::Static);
    Instances->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Instances->SetCanEverAffectNavigation(false);
}
int32 AValleyCluster::Populate(UStaticMesh* Asset,const TArray<FTransform>& Placements,int32 CullDistance,bool Shadows)
{
    if (!Asset || !Placements.Num() || Instances->GetInstanceCount()) return 0;
    Instances->SetStaticMesh(Asset);
    Instances->SetCastShadow(Shadows);
    Instances->SetCullDistances(CullDistance*4/5,CullDistance);
    Instances->AddInstances(Placements,false,true,false);
    return Instances->GetInstanceCount();
}
AValleyBlocker::AValleyBlocker()
{
    BoundsBox=CreateDefaultSubobject<UBoxComponent>(TEXT("Solid"));
    SetRootComponent(BoundsBox);
    BoundsBox->SetMobility(EComponentMobility::Static);
    BoundsBox->SetCollisionProfileName(TEXT("BlockAll"));
    BoundsBox->SetHiddenInGame(true);
    BoundsBox->SetGenerateOverlapEvents(false);
}
void AValleyBlocker::SizeVolume(FVector HalfSize)
{
    BoundsBox->SetBoxExtent(HalfSize);
}
AValleySeat::AValleySeat()
{
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Seat")));
}
